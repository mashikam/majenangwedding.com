from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, status
from fastapi.responses import FileResponse, StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, date, timedelta
from passlib.context import CryptContext
import jwt
from jwt.exceptions import InvalidTokenError
import io
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image as RLImage
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT settings
SECRET_KEY = os.environ.get('SECRET_KEY')
if not SECRET_KEY:
    raise ValueError("SECRET_KEY environment variable must be set")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24 * 30  # 30 days

# Create uploads directory
UPLOADS_DIR = ROOT_DIR / 'uploads'
UPLOADS_DIR.mkdir(exist_ok=True)

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserRole(str):
    ADMIN = "admin"
    CUSTOMER = "customer"
    MUA = "mua"

class BookingStatus(str):
    PENDING_PAYMENT = "pending_payment"
    PENDING_VERIFICATION = "pending_verification"
    VERIFIED = "verified"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    REJECTED = "rejected"

class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    phone: str
    role: str

class UserCreate(BaseModel):
    email: EmailStr
    full_name: str
    phone: str
    password: str
    role: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: EmailStr
    full_name: str
    phone: str
    role: str
    created_at: datetime

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class MUAProfile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    business_name: str
    description: str
    location: str
    profile_image: Optional[str] = None
    portfolio_images: List[str] = []
    rating: float = 0.0
    total_reviews: int = 0
    created_at: datetime

class MUAProfileCreate(BaseModel):
    business_name: str
    description: str
    location: str

class MUAProfileUpdate(BaseModel):
    business_name: Optional[str] = None
    description: Optional[str] = None
    location: Optional[str] = None

class Package(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    mua_id: str
    mua_profile: Optional[dict] = None
    name: str
    description: str
    price: float
    duration_hours: int
    includes: List[str]
    images: List[str] = []
    is_active: bool = True
    created_at: datetime

class PackageCreate(BaseModel):
    name: str
    description: str
    price: float
    duration_hours: int
    includes: List[str]

class PackageUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    duration_hours: Optional[int] = None
    includes: Optional[List[str]] = None
    is_active: Optional[bool] = None

class Booking(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    customer_id: str
    customer_name: str
    package_id: str
    package_name: str
    mua_id: str
    mua_name: str
    wedding_date: date
    total_price: float
    status: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class BookingCreate(BaseModel):
    package_id: str
    wedding_date: str
    notes: Optional[str] = None

class Payment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    booking_id: str
    amount: float
    proof_image: Optional[str] = None
    bank_name: Optional[str] = None
    account_number: Optional[str] = None
    payment_date: Optional[datetime] = None
    verified_at: Optional[datetime] = None
    verified_by: Optional[str] = None
    status: str
    notes: Optional[str] = None
    created_at: datetime

class PaymentProofUpload(BaseModel):
    bank_name: str
    account_number: str
    notes: Optional[str] = None

class PaymentVerification(BaseModel):
    status: str  # verified or rejected
    notes: Optional[str] = None

class Review(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    booking_id: str
    customer_id: str
    customer_name: str
    mua_id: str
    package_id: str
    rating: int
    comment: str
    images: List[str] = []
    created_at: datetime

class ReviewCreate(BaseModel):
    booking_id: str
    rating: int
    comment: str

# Notification Models
class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    title: str
    message: str
    type: str  # booking, payment, review, system
    reference_id: Optional[str] = None
    is_read: bool = False
    created_at: datetime

class NotificationCreate(BaseModel):
    user_id: str
    title: str
    message: str
    type: str
    reference_id: Optional[str] = None

class BankAccount(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    bank_name: str
    account_number: str
    account_holder: str
    is_active: bool = True

class BankAccountCreate(BaseModel):
    bank_name: str
    account_number: str
    account_holder: str

class BankAccountUpdate(BaseModel):
    bank_name: Optional[str] = None
    account_number: Optional[str] = None
    account_holder: Optional[str] = None
    is_active: Optional[bool] = None

# ==================== AUTH UTILITIES ====================

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(lambda: None)):
    from fastapi import Header
    async def get_token(authorization: str = Header(None)):
        if not authorization:
            raise HTTPException(status_code=401, detail="Not authenticated")
        try:
            scheme, token = authorization.split()
            if scheme.lower() != 'bearer':
                raise HTTPException(status_code=401, detail="Invalid authentication scheme")
            return token
        except ValueError:
            raise HTTPException(status_code=401, detail="Invalid authorization header")
    
    if token is None:
        token = await get_token()
    
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user_doc is None:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**user_doc)

# Dependency to get token from header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
security = HTTPBearer()

# Helper function to create notifications
async def create_notification(user_id: str, title: str, message: str, notif_type: str, reference_id: str = None):
    notif_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "title": title,
        "message": message,
        "type": notif_type,
        "reference_id": reference_id,
        "is_read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notif_doc)
    return notif_doc

async def get_current_user_from_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user_doc is None:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**user_doc)

def require_role(allowed_roles: List[str]):
    async def role_checker(current_user: User = Depends(get_current_user_from_token)):
        if current_user.role not in allowed_roles:
            raise HTTPException(status_code=403, detail="Not authorized")
        return current_user
    return role_checker

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = str(uuid.uuid4())
    hashed_password = get_password_hash(user_data.password)
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "full_name": user_data.full_name,
        "phone": user_data.phone,
        "role": user_data.role,
        "password": hashed_password,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # If MUA, create profile
    if user_data.role == UserRole.MUA:
        mua_profile = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "business_name": user_data.full_name,
            "description": "",
            "location": "",
            "profile_image": None,
            "portfolio_images": [],
            "rating": 0.0,
            "total_reviews": 0,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.mua_profiles.insert_one(mua_profile)
    
    # Create token
    access_token = create_access_token(data={"sub": user_id})
    
    user_doc.pop('password')
    user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user=User(**user_doc)
    )

@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": user_doc['id']})
    
    user_doc.pop('password')
    user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user=User(**user_doc)
    )

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user_from_token)):
    return current_user

# ==================== PACKAGE ENDPOINTS ====================

@api_router.get("/packages", response_model=List[Package])
async def get_packages(
    search: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    location: Optional[str] = None,
    mua_id: Optional[str] = None
):
    query = {"is_active": True}
    
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    if min_price is not None:
        query["price"] = {"$gte": min_price}
    
    if max_price is not None:
        if "price" in query:
            query["price"]["$lte"] = max_price
        else:
            query["price"] = {"$lte": max_price}
    
    if mua_id:
        query["mua_id"] = mua_id
    
    packages = await db.packages.find(query, {"_id": 0}).to_list(1000)
    
    # Enrich with MUA profile
    for package in packages:
        mua_profile = await db.mua_profiles.find_one({"user_id": package['mua_id']}, {"_id": 0})
        if mua_profile:
            package['mua_profile'] = mua_profile
        package['created_at'] = datetime.fromisoformat(package['created_at'])
    
    # Filter by location if needed
    if location:
        packages = [p for p in packages if p.get('mua_profile') and location.lower() in p['mua_profile'].get('location', '').lower()]
    
    return packages

@api_router.get("/packages/{package_id}", response_model=Package)
async def get_package(package_id: str):
    package = await db.packages.find_one({"id": package_id}, {"_id": 0})
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    
    # Enrich with MUA profile
    mua_profile = await db.mua_profiles.find_one({"user_id": package['mua_id']}, {"_id": 0})
    if mua_profile:
        package['mua_profile'] = mua_profile
    
    package['created_at'] = datetime.fromisoformat(package['created_at'])
    return Package(**package)

@api_router.post("/packages", response_model=Package)
async def create_package(
    package_data: PackageCreate,
    current_user: User = Depends(require_role([UserRole.MUA]))
):
    package_id = str(uuid.uuid4())
    
    package_doc = {
        "id": package_id,
        "mua_id": current_user.id,
        "name": package_data.name,
        "description": package_data.description,
        "price": package_data.price,
        "duration_hours": package_data.duration_hours,
        "includes": package_data.includes,
        "images": [],
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.packages.insert_one(package_doc)
    package_doc['created_at'] = datetime.fromisoformat(package_doc['created_at'])
    return Package(**package_doc)

@api_router.put("/packages/{package_id}", response_model=Package)
async def update_package(
    package_id: str,
    package_data: PackageUpdate,
    current_user: User = Depends(require_role([UserRole.MUA]))
):
    package = await db.packages.find_one({"id": package_id, "mua_id": current_user.id})
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    
    update_data = {k: v for k, v in package_data.dict(exclude_unset=True).items() if v is not None}
    
    if update_data:
        await db.packages.update_one({"id": package_id}, {"$set": update_data})
    
    updated_package = await db.packages.find_one({"id": package_id}, {"_id": 0})
    updated_package['created_at'] = datetime.fromisoformat(updated_package['created_at'])
    return Package(**updated_package)

@api_router.delete("/packages/{package_id}")
async def delete_package(
    package_id: str,
    current_user: User = Depends(require_role([UserRole.MUA]))
):
    result = await db.packages.delete_one({"id": package_id, "mua_id": current_user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Package not found")
    return {"message": "Package deleted"}

# Package image upload endpoint
@api_router.post("/packages/{package_id}/upload-images")
async def upload_package_images(
    package_id: str,
    files: List[UploadFile] = File(...),
    current_user: User = Depends(require_role([UserRole.MUA]))
):
    """MUA uploads images for their package"""
    package = await db.packages.find_one({"id": package_id, "mua_id": current_user.id})
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    
    uploaded_images = []
    for file in files[:10]:  # Max 10 images
        file_ext = file.filename.split('.')[-1].lower()
        if file_ext not in ['jpg', 'jpeg', 'png', 'webp']:
            continue
        filename = f"package_{package_id}_{uuid.uuid4()}.{file_ext}"
        filepath = UPLOADS_DIR / filename
        
        with open(filepath, "wb") as f:
            content = await file.read()
            f.write(content)
        
        uploaded_images.append(filename)
    
    # Add new images to existing ones
    existing_images = package.get('images', [])
    all_images = existing_images + uploaded_images
    
    await db.packages.update_one(
        {"id": package_id},
        {"$set": {"images": all_images}}
    )
    
    return {"message": "Images uploaded", "images": uploaded_images, "total_images": len(all_images)}

@api_router.delete("/packages/{package_id}/images/{filename}")
async def delete_package_image(
    package_id: str,
    filename: str,
    current_user: User = Depends(require_role([UserRole.MUA]))
):
    """MUA deletes an image from their package"""
    package = await db.packages.find_one({"id": package_id, "mua_id": current_user.id})
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    
    images = package.get('images', [])
    if filename in images:
        images.remove(filename)
        await db.packages.update_one(
            {"id": package_id},
            {"$set": {"images": images}}
        )
        # Optionally delete the file
        filepath = UPLOADS_DIR / filename
        if filepath.exists():
            filepath.unlink()
    
    return {"message": "Image deleted"}

# Admin package image upload endpoint
@api_router.post("/admin/packages/{package_id}/upload-images")
async def admin_upload_package_images(
    package_id: str,
    files: List[UploadFile] = File(...),
    current_user: User = Depends(require_role([UserRole.ADMIN]))
):
    """Admin uploads images for any package"""
    package = await db.packages.find_one({"id": package_id})
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    
    uploaded_images = []
    for file in files[:10]:  # Max 10 images
        file_ext = file.filename.split('.')[-1].lower()
        if file_ext not in ['jpg', 'jpeg', 'png', 'webp']:
            continue
        filename = f"package_{package_id}_{uuid.uuid4()}.{file_ext}"
        filepath = UPLOADS_DIR / filename
        
        with open(filepath, "wb") as f:
            content = await file.read()
            f.write(content)
        
        uploaded_images.append(filename)
    
    # Add new images to existing ones
    existing_images = package.get('images', [])
    all_images = existing_images + uploaded_images
    
    await db.packages.update_one(
        {"id": package_id},
        {"$set": {"images": all_images}}
    )
    
    return {"message": "Images uploaded", "images": uploaded_images, "total_images": len(all_images)}

# Admin package management endpoints

class AdminPackageCreate(BaseModel):
    mua_id: str
    name: str
    description: str
    price: float
    duration_hours: int
    includes: List[str]

@api_router.get("/admin/muas")
async def get_all_muas(current_user: User = Depends(require_role([UserRole.ADMIN]))):
    """Get all MUA users with their profiles for admin to select when creating packages"""
    mua_users = await db.users.find({"role": UserRole.MUA}, {"_id": 0, "password": 0}).to_list(1000)
    
    result = []
    for mua in mua_users:
        profile = await db.mua_profiles.find_one({"user_id": mua['id']}, {"_id": 0})
        mua['created_at'] = datetime.fromisoformat(mua['created_at'])
        if profile:
            profile['created_at'] = datetime.fromisoformat(profile['created_at'])
            mua['profile'] = profile
        result.append(mua)
    
    return result

@api_router.post("/admin/packages", response_model=Package)
async def admin_create_package(
    package_data: AdminPackageCreate,
    current_user: User = Depends(require_role([UserRole.ADMIN]))
):
    """Admin can create package for any MUA"""
    # Verify MUA exists
    mua = await db.users.find_one({"id": package_data.mua_id, "role": UserRole.MUA})
    if not mua:
        raise HTTPException(status_code=404, detail="MUA not found")
    
    package_id = str(uuid.uuid4())
    
    package_doc = {
        "id": package_id,
        "mua_id": package_data.mua_id,
        "name": package_data.name,
        "description": package_data.description,
        "price": package_data.price,
        "duration_hours": package_data.duration_hours,
        "includes": package_data.includes,
        "images": [],
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.packages.insert_one(package_doc)
    package_doc['created_at'] = datetime.fromisoformat(package_doc['created_at'])
    return Package(**package_doc)

@api_router.put("/admin/packages/{package_id}")
async def admin_update_package(
    package_id: str,
    package_data: PackageUpdate,
    current_user: User = Depends(require_role([UserRole.ADMIN]))
):
    update_data = {k: v for k, v in package_data.dict(exclude_unset=True).items() if v is not None}
    
    if update_data:
        await db.packages.update_one({"id": package_id}, {"$set": update_data})
    
    updated_package = await db.packages.find_one({"id": package_id}, {"_id": 0})
    if not updated_package:
        raise HTTPException(status_code=404, detail="Package not found")
    
    updated_package['created_at'] = datetime.fromisoformat(updated_package['created_at'])
    return Package(**updated_package)

@api_router.delete("/admin/packages/{package_id}")
async def admin_delete_package(
    package_id: str,
    current_user: User = Depends(require_role([UserRole.ADMIN]))
):
    result = await db.packages.delete_one({"id": package_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Package not found")
    return {"message": "Package deleted by admin"}

# ==================== MUA PROFILE ENDPOINTS ====================

@api_router.get("/mua/profile", response_model=MUAProfile)
async def get_my_mua_profile(current_user: User = Depends(require_role([UserRole.MUA]))):
    profile = await db.mua_profiles.find_one({"user_id": current_user.id}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    profile['created_at'] = datetime.fromisoformat(profile['created_at'])
    return MUAProfile(**profile)

@api_router.put("/mua/profile", response_model=MUAProfile)
async def update_mua_profile(
    profile_data: MUAProfileUpdate,
    current_user: User = Depends(require_role([UserRole.MUA]))
):
    update_data = {k: v for k, v in profile_data.dict(exclude_unset=True).items() if v is not None}
    
    if update_data:
        await db.mua_profiles.update_one({"user_id": current_user.id}, {"$set": update_data})
    
    profile = await db.mua_profiles.find_one({"user_id": current_user.id}, {"_id": 0})
    profile['created_at'] = datetime.fromisoformat(profile['created_at'])
    return MUAProfile(**profile)

@api_router.get("/mua/{mua_id}", response_model=MUAProfile)
async def get_mua_profile(mua_id: str):
    profile = await db.mua_profiles.find_one({"user_id": mua_id}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    profile['created_at'] = datetime.fromisoformat(profile['created_at'])
    return MUAProfile(**profile)

# ==================== BOOKING ENDPOINTS ====================

@api_router.post("/bookings", response_model=Booking)
async def create_booking(
    booking_data: BookingCreate,
    current_user: User = Depends(require_role([UserRole.CUSTOMER]))
):
    # Get package
    package = await db.packages.find_one({"id": booking_data.package_id})
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    
    # Parse date
    try:
        wedding_date = datetime.strptime(booking_data.wedding_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format")
    
    # Check if date is in the past
    if wedding_date < date.today():
        raise HTTPException(status_code=400, detail="Cannot book past dates")
    
    # Check for double booking
    # Prevent double booking for any status except cancelled or rejected
    existing_booking = await db.bookings.find_one({
        "mua_id": package['mua_id'],
        "wedding_date": wedding_date.isoformat(),
        "status": {"$nin": [BookingStatus.CANCELLED, BookingStatus.REJECTED]}
    })
    
    if existing_booking:
        raise HTTPException(status_code=400, detail="This date is already booked")
    
    # Get MUA info
    mua_profile = await db.mua_profiles.find_one({"user_id": package['mua_id']}, {"_id": 0})
    
    booking_id = str(uuid.uuid4())
    
    booking_doc = {
        "id": booking_id,
        "customer_id": current_user.id,
        "customer_name": current_user.full_name,
        "package_id": booking_data.package_id,
        "package_name": package['name'],
        "mua_id": package['mua_id'],
        "mua_name": mua_profile['business_name'] if mua_profile else "Unknown",
        "wedding_date": wedding_date.isoformat(),
        "total_price": package['price'],
        "status": BookingStatus.PENDING_PAYMENT,
        "notes": booking_data.notes,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.bookings.insert_one(booking_doc)
    
    # Create payment record
    payment_doc = {
        "id": str(uuid.uuid4()),
        "booking_id": booking_id,
        "amount": package['price'],
        "proof_image": None,
        "bank_name": None,
        "account_number": None,
        "payment_date": None,
        "verified_at": None,
        "verified_by": None,
        "status": BookingStatus.PENDING_PAYMENT,
        "notes": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payments.insert_one(payment_doc)
    
    # Create notifications
    # Notify MUA about new booking
    await create_notification(
        user_id=package['mua_id'],
        title="Pesanan Baru",
        message=f"Anda mendapat pesanan baru dari {current_user.full_name} untuk tanggal {wedding_date.strftime('%d %B %Y')}.",
        notif_type="booking",
        reference_id=booking_id
    )
    
    # Notify Customer about booking confirmation
    await create_notification(
        user_id=current_user.id,
        title="Pesanan Berhasil Dibuat",
        message=f"Pesanan Anda untuk {package['name']} pada tanggal {wedding_date.strftime('%d %B %Y')} telah berhasil dibuat. Silakan lakukan pembayaran.",
        notif_type="booking",
        reference_id=booking_id
    )
    
    booking_doc['created_at'] = datetime.fromisoformat(booking_doc['created_at'])
    booking_doc['updated_at'] = datetime.fromisoformat(booking_doc['updated_at'])
    booking_doc['wedding_date'] = wedding_date
    
    return Booking(**booking_doc)

@api_router.get("/bookings", response_model=List[Booking])
async def get_bookings(current_user: User = Depends(get_current_user_from_token)):
    if current_user.role == UserRole.CUSTOMER:
        query = {"customer_id": current_user.id}
    elif current_user.role == UserRole.MUA:
        query = {"mua_id": current_user.id}
    elif current_user.role == UserRole.ADMIN:
        query = {}
    else:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    bookings = await db.bookings.find(query, {"_id": 0}).to_list(1000)
    
    for booking in bookings:
        booking['created_at'] = datetime.fromisoformat(booking['created_at'])
        booking['updated_at'] = datetime.fromisoformat(booking['updated_at'])
        booking['wedding_date'] = datetime.fromisoformat(booking['wedding_date']).date()
    
    return bookings

@api_router.get("/bookings/{booking_id}", response_model=Booking)
async def get_booking(booking_id: str, current_user: User = Depends(get_current_user_from_token)):
    booking = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    # Check authorization
    if current_user.role not in [UserRole.ADMIN] and \
       booking['customer_id'] != current_user.id and \
       booking['mua_id'] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    booking['created_at'] = datetime.fromisoformat(booking['created_at'])
    booking['updated_at'] = datetime.fromisoformat(booking['updated_at'])
    booking['wedding_date'] = datetime.fromisoformat(booking['wedding_date']).date()
    
    return Booking(**booking)

@api_router.put("/bookings/{booking_id}/cancel")
async def cancel_booking(
    booking_id: str,
    current_user: User = Depends(get_current_user_from_token)
):
    booking = await db.bookings.find_one({"id": booking_id})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    # Check authorization
    if current_user.role not in [UserRole.ADMIN] and booking['customer_id'] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {"status": BookingStatus.CANCELLED, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Booking cancelled"}

# Admin booking management endpoints
class AdminBookingUpdate(BaseModel):
    status: Optional[str] = None
    wedding_date: Optional[str] = None
    notes: Optional[str] = None

@api_router.put("/admin/bookings/{booking_id}")
async def admin_update_booking(
    booking_id: str,
    booking_data: AdminBookingUpdate,
    current_user: User = Depends(require_role([UserRole.ADMIN]))
):
    """Admin can update booking status, date, or notes"""
    booking = await db.bookings.find_one({"id": booking_id})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    
    if booking_data.status:
        update_data["status"] = booking_data.status
    
    if booking_data.wedding_date:
        update_data["wedding_date"] = booking_data.wedding_date
    
    if booking_data.notes is not None:
        update_data["notes"] = booking_data.notes
    
    await db.bookings.update_one({"id": booking_id}, {"$set": update_data})
    
    # Create notification for customer
    status_messages = {
        "verified": "diverifikasi",
        "completed": "selesai",
        "cancelled": "dibatalkan",
        "rejected": "ditolak"
    }
    if booking_data.status and booking_data.status in status_messages:
        await create_notification(
            user_id=booking['customer_id'],
            title="Status Booking Update",
            message=f"Booking {booking['package_name']} telah {status_messages[booking_data.status]}.",
            notif_type="booking",
            reference_id=booking_id
        )
    
    return {"message": "Booking updated successfully"}

@api_router.delete("/admin/bookings/{booking_id}")
async def admin_delete_booking(
    booking_id: str,
    current_user: User = Depends(require_role([UserRole.ADMIN]))
):
    """Admin can delete a booking"""
    booking = await db.bookings.find_one({"id": booking_id})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    # Delete related payment record
    await db.payments.delete_one({"booking_id": booking_id})
    
    # Delete booking
    await db.bookings.delete_one({"id": booking_id})
    
    return {"message": "Booking deleted successfully"}

# ==================== PAYMENT ENDPOINTS ====================

@api_router.post("/payments/{booking_id}/upload-proof")
async def upload_payment_proof(
    booking_id: str,
    file: UploadFile = File(...),
    bank_name: str = None,
    account_number: str = None,
    current_user: User = Depends(require_role([UserRole.CUSTOMER]))
):
    # Check booking
    booking = await db.bookings.find_one({"id": booking_id, "customer_id": current_user.id})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    # Save file
    file_ext = file.filename.split('.')[-1]
    filename = f"payment_{booking_id}_{uuid.uuid4()}.{file_ext}"
    filepath = UPLOADS_DIR / filename
    
    with open(filepath, "wb") as f:
        content = await file.read()
        f.write(content)
    
    # Update payment
    await db.payments.update_one(
        {"booking_id": booking_id},
        {"$set": {
            "proof_image": filename,
            "bank_name": bank_name,
            "account_number": account_number,
            "payment_date": datetime.now(timezone.utc).isoformat(),
            "status": BookingStatus.PENDING_VERIFICATION
        }}
    )
    
    # Update booking status
    await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {"status": BookingStatus.PENDING_VERIFICATION, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Payment proof uploaded"}

@api_router.get("/payments/{booking_id}", response_model=Payment)
async def get_payment(booking_id: str, current_user: User = Depends(get_current_user_from_token)):
    payment = await db.payments.find_one({"booking_id": booking_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    # Check authorization
    booking = await db.bookings.find_one({"id": booking_id})
    if current_user.role not in [UserRole.ADMIN] and \
       booking['customer_id'] != current_user.id and \
       booking['mua_id'] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    for date_field in ['created_at', 'payment_date', 'verified_at']:
        if payment.get(date_field):
            payment[date_field] = datetime.fromisoformat(payment[date_field])
    
    return Payment(**payment)

@api_router.get("/uploads/{filename}")
async def get_upload(filename: str):
    filepath = UPLOADS_DIR / filename
    if not filepath.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(filepath)

@api_router.put("/payments/{booking_id}/verify")
async def verify_payment(
    booking_id: str,
    verification: PaymentVerification,
    current_user: User = Depends(require_role([UserRole.ADMIN]))
):
    payment = await db.payments.find_one({"booking_id": booking_id})
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    new_status = BookingStatus.VERIFIED if verification.status == "verified" else BookingStatus.REJECTED
    
    await db.payments.update_one(
        {"booking_id": booking_id},
        {"$set": {
            "status": new_status,
            "verified_at": datetime.now(timezone.utc).isoformat(),
            "verified_by": current_user.id,
            "notes": verification.notes
        }}
    )
    
    await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {"status": new_status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Create notification for customer
    booking = await db.bookings.find_one({"id": booking_id})
    if booking:
        status_text = "diverifikasi" if new_status == BookingStatus.VERIFIED else "ditolak"
        await create_notification(
            user_id=booking['customer_id'],
            title="Status Pembayaran Update",
            message=f"Pembayaran untuk booking {booking['package_name']} telah {status_text}.",
            notif_type="payment",
            reference_id=booking_id
        )
    
    return {"message": "Payment verified"}

# ==================== REVIEW ENDPOINTS ====================

@api_router.post("/reviews", response_model=Review)
async def create_review(
    review_data: ReviewCreate,
    current_user: User = Depends(require_role([UserRole.CUSTOMER]))
):
    # Check booking
    booking = await db.bookings.find_one({"id": review_data.booking_id, "customer_id": current_user.id})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    # Check if already reviewed
    existing_review = await db.reviews.find_one({"booking_id": review_data.booking_id})
    if existing_review:
        raise HTTPException(status_code=400, detail="Already reviewed")
    
    review_id = str(uuid.uuid4())
    
    review_doc = {
        "id": review_id,
        "booking_id": review_data.booking_id,
        "customer_id": current_user.id,
        "customer_name": current_user.full_name,
        "mua_id": booking['mua_id'],
        "package_id": booking['package_id'],
        "rating": review_data.rating,
        "comment": review_data.comment,
        "images": [],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.reviews.insert_one(review_doc)
    
    # Update MUA rating
    reviews = await db.reviews.find({"mua_id": booking['mua_id']}, {"_id": 0}).to_list(1000)
    avg_rating = sum(r['rating'] for r in reviews) / len(reviews)
    
    await db.mua_profiles.update_one(
        {"user_id": booking['mua_id']},
        {"$set": {"rating": avg_rating, "total_reviews": len(reviews)}}
    )
    
    # Create notification for MUA
    await create_notification(
        user_id=booking['mua_id'],
        title="Review Baru",
        message=f"Anda mendapat review baru dari {current_user.full_name} dengan rating {review_data.rating} bintang.",
        notif_type="review",
        reference_id=review_id
    )
    
    review_doc['created_at'] = datetime.fromisoformat(review_doc['created_at'])
    return Review(**review_doc)

@api_router.post("/reviews/{review_id}/upload-images")
async def upload_review_images(
    review_id: str,
    files: List[UploadFile] = File(...),
    current_user: User = Depends(require_role([UserRole.CUSTOMER]))
):
    review = await db.reviews.find_one({"id": review_id, "customer_id": current_user.id})
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    
    uploaded_images = []
    for file in files[:5]:  # Max 5 images
        file_ext = file.filename.split('.')[-1]
        filename = f"review_{review_id}_{uuid.uuid4()}.{file_ext}"
        filepath = UPLOADS_DIR / filename
        
        with open(filepath, "wb") as f:
            content = await file.read()
            f.write(content)
        
        uploaded_images.append(filename)
    
    await db.reviews.update_one(
        {"id": review_id},
        {"$push": {"images": {"$each": uploaded_images}}}
    )
    
    return {"message": "Images uploaded", "images": uploaded_images}

@api_router.get("/reviews/mua/{mua_id}", response_model=List[Review])
async def get_mua_reviews(mua_id: str):
    reviews = await db.reviews.find({"mua_id": mua_id}, {"_id": 0}).to_list(1000)
    for review in reviews:
        review['created_at'] = datetime.fromisoformat(review['created_at'])
        if 'images' not in review:
            review['images'] = []
    return reviews

# ==================== NOTIFICATION ENDPOINTS ====================

@api_router.get("/notifications", response_model=List[Notification])
async def get_notifications(current_user: User = Depends(get_current_user_from_token)):
    notifications = await db.notifications.find(
        {"user_id": current_user.id}, 
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    for notif in notifications:
        notif['created_at'] = datetime.fromisoformat(notif['created_at'])
    
    return notifications

@api_router.get("/notifications/unread-count")
async def get_unread_count(current_user: User = Depends(get_current_user_from_token)):
    count = await db.notifications.count_documents({
        "user_id": current_user.id,
        "is_read": False
    })
    return {"count": count}

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: User = Depends(get_current_user_from_token)
):
    result = await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user.id},
        {"$set": {"is_read": True}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Notification marked as read"}

@api_router.put("/notifications/mark-all-read")
async def mark_all_notifications_read(current_user: User = Depends(get_current_user_from_token)):
    await db.notifications.update_many(
        {"user_id": current_user.id, "is_read": False},
        {"$set": {"is_read": True}}
    )
    return {"message": "All notifications marked as read"}

# ==================== BANK ACCOUNT ENDPOINTS ====================

@api_router.get("/bank-accounts", response_model=List[BankAccount])
async def get_bank_accounts():
    accounts = await db.bank_accounts.find({"is_active": True}, {"_id": 0}).to_list(100)
    return accounts

@api_router.post("/admin/bank-accounts", response_model=BankAccount)
async def create_bank_account(
    account_data: BankAccountCreate,
    current_user: User = Depends(require_role([UserRole.ADMIN]))
):
    account_id = str(uuid.uuid4())
    account_doc = {
        "id": account_id,
        "bank_name": account_data.bank_name,
        "account_number": account_data.account_number,
        "account_holder": account_data.account_holder,
        "is_active": True
    }
    await db.bank_accounts.insert_one(account_doc)
    return BankAccount(**account_doc)

@api_router.put("/admin/bank-accounts/{account_id}", response_model=BankAccount)
async def update_bank_account(
    account_id: str,
    account_data: BankAccountUpdate,
    current_user: User = Depends(require_role([UserRole.ADMIN]))
):
    update_data = {k: v for k, v in account_data.dict(exclude_unset=True).items() if v is not None}
    if update_data:
        await db.bank_accounts.update_one({"id": account_id}, {"$set": update_data})
    
    account = await db.bank_accounts.find_one({"id": account_id}, {"_id": 0})
    return BankAccount(**account)

# ==================== ADMIN ENDPOINTS ====================

@api_router.get("/admin/users", response_model=List[User])
async def get_all_users(current_user: User = Depends(require_role([UserRole.ADMIN]))):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    for user in users:
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    return users

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None

@api_router.put("/admin/users/{user_id}")
async def update_user(
    user_id: str,
    user_data: UserUpdate,
    current_user: User = Depends(require_role([UserRole.ADMIN]))
):
    update_data = {k: v for k, v in user_data.dict(exclude_unset=True).items() if v is not None}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    
    result = await db.users.update_one({"id": user_id}, {"$set": update_data})
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found or no changes made")
    
    return {"message": "User updated successfully"}

@api_router.delete("/admin/users/{user_id}")
async def delete_user(
    user_id: str,
    current_user: User = Depends(require_role([UserRole.ADMIN]))
):
    # Prevent deleting self
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    # Check if user exists
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # If MUA, delete their profile and packages
    if user['role'] == UserRole.MUA:
        await db.mua_profiles.delete_many({"user_id": user_id})
        await db.packages.delete_many({"mua_id": user_id})
    
    # Delete user
    await db.users.delete_one({"id": user_id})
    
    return {"message": "User deleted successfully"}

@api_router.get("/admin/stats")
async def get_admin_stats(current_user: User = Depends(require_role([UserRole.ADMIN]))):
    total_customers = await db.users.count_documents({"role": UserRole.CUSTOMER})
    total_muas = await db.users.count_documents({"role": UserRole.MUA})
    total_bookings = await db.bookings.count_documents({})
    total_revenue = 0
    
    verified_bookings = await db.bookings.find({"status": BookingStatus.VERIFIED}, {"_id": 0}).to_list(10000)
    total_revenue = sum(b['total_price'] for b in verified_bookings)
    
    pending_verifications = await db.bookings.count_documents({"status": BookingStatus.PENDING_VERIFICATION})
    
    return {
        "total_customers": total_customers,
        "total_muas": total_muas,
        "total_bookings": total_bookings,
        "total_revenue": total_revenue,
        "pending_verifications": pending_verifications
    }

# ==================== REPORTS ENDPOINTS ====================

@api_router.get("/reports/mua/{mua_id}/pdf")
async def generate_mua_report_pdf(
    mua_id: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: User = Depends(get_current_user_from_token)
):
    # Authorization check
    if current_user.role != UserRole.ADMIN and current_user.id != mua_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Get MUA profile
    mua_profile = await db.mua_profiles.find_one({"user_id": mua_id}, {"_id": 0})
    if not mua_profile:
        raise HTTPException(status_code=404, detail="MUA not found")
    
    # Build query
    query = {"mua_id": mua_id, "status": BookingStatus.VERIFIED}
    if start_date or end_date:
        date_query = {}
        if start_date:
            date_query["$gte"] = start_date
        if end_date:
            date_query["$lte"] = end_date
        if date_query:
            query["wedding_date"] = date_query
    
    bookings = await db.bookings.find(query, {"_id": 0}).to_list(10000)
    
    # Generate PDF
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4)
    elements = []
    styles = getSampleStyleSheet()
    
    # Title
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        textColor=colors.HexColor('#5B21B6'),
        spaceAfter=30,
        alignment=TA_CENTER
    )
    elements.append(Paragraph(f"Laporan Keuangan - {mua_profile['business_name']}", title_style))
    elements.append(Spacer(1, 0.2*inch))
    
    # Summary
    total_revenue = sum(b['total_price'] for b in bookings)
    elements.append(Paragraph(f"<b>Total Transaksi:</b> {len(bookings)}", styles['Normal']))
    elements.append(Paragraph(f"<b>Total Pendapatan:</b> Rp {total_revenue:,.0f}", styles['Normal']))
    elements.append(Spacer(1, 0.3*inch))
    
    # Table
    if bookings:
        data = [['No', 'Tanggal Acara', 'Customer', 'Paket', 'Harga']]
        for idx, booking in enumerate(bookings, 1):
            data.append([
                str(idx),
                booking['wedding_date'],
                booking['customer_name'],
                booking['package_name'],
                f"Rp {booking['total_price']:,.0f}"
            ])
        
        table = Table(data, colWidths=[0.5*inch, 1.5*inch, 2*inch, 2*inch, 1.5*inch])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#A78BFA')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.white),
            ('GRID', (0, 0), (-1, -1), 1, colors.grey)
        ]))
        elements.append(table)
    else:
        elements.append(Paragraph("Tidak ada transaksi dalam periode ini.", styles['Normal']))
    
    doc.build(elements)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=laporan_{mua_profile['business_name']}.pdf"}
    )

@api_router.get("/reports/mua/{mua_id}/excel")
async def generate_mua_report_excel(
    mua_id: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: User = Depends(get_current_user_from_token)
):
    # Authorization check
    if current_user.role != UserRole.ADMIN and current_user.id != mua_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Get MUA profile
    mua_profile = await db.mua_profiles.find_one({"user_id": mua_id}, {"_id": 0})
    if not mua_profile:
        raise HTTPException(status_code=404, detail="MUA not found")
    
    # Build query
    query = {"mua_id": mua_id, "status": BookingStatus.VERIFIED}
    if start_date or end_date:
        date_query = {}
        if start_date:
            date_query["$gte"] = start_date
        if end_date:
            date_query["$lte"] = end_date
        if date_query:
            query["wedding_date"] = date_query
    
    bookings = await db.bookings.find(query, {"_id": 0}).to_list(10000)
    
    # Generate Excel
    wb = Workbook()
    ws = wb.active
    ws.title = "Laporan Keuangan"
    
    # Header
    ws.merge_cells('A1:E1')
    ws['A1'] = f"Laporan Keuangan - {mua_profile['business_name']}"
    ws['A1'].font = Font(bold=True, size=16, color="5B21B6")
    ws['A1'].alignment = Alignment(horizontal='center')
    
    # Summary
    total_revenue = sum(b['total_price'] for b in bookings)
    ws['A3'] = "Total Transaksi:"
    ws['B3'] = len(bookings)
    ws['A4'] = "Total Pendapatan:"
    ws['B4'] = f"Rp {total_revenue:,.0f}"
    
    # Table headers
    headers = ['No', 'Tanggal Acara', 'Customer', 'Paket', 'Harga']
    for col_num, header in enumerate(headers, 1):
        cell = ws.cell(row=6, column=col_num)
        cell.value = header
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill(start_color="A78BFA", end_color="A78BFA", fill_type="solid")
        cell.alignment = Alignment(horizontal='center')
    
    # Data
    for idx, booking in enumerate(bookings, 1):
        row_num = idx + 6
        ws.cell(row=row_num, column=1, value=idx)
        ws.cell(row=row_num, column=2, value=booking['wedding_date'])
        ws.cell(row=row_num, column=3, value=booking['customer_name'])
        ws.cell(row=row_num, column=4, value=booking['package_name'])
        ws.cell(row=row_num, column=5, value=f"Rp {booking['total_price']:,.0f}")
    
    # Save to buffer
    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=laporan_{mua_profile['business_name']}.xlsx"}
    )

# ==================== INITIALIZATION ====================

@api_router.post("/init")
async def initialize_system():
    """Initialize system with default admin and bank accounts"""
    # Check if admin exists
    admin = await db.users.find_one({"role": UserRole.ADMIN})
    if not admin:
        admin_id = str(uuid.uuid4())
        admin_doc = {
            "id": admin_id,
            "email": "admin@majenangwedding.com",
            "full_name": "Administrator",
            "phone": "081234567890",
            "role": UserRole.ADMIN,
            "password": get_password_hash("admin123"),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(admin_doc)
    
    # Check if bank accounts exist
    bank_count = await db.bank_accounts.count_documents({})
    if bank_count == 0:
        banks = [
            {"id": str(uuid.uuid4()), "bank_name": "Bank Mandiri", "account_number": "1170010343044", "account_holder": "Walidy Rahman Hakim", "is_active": True},
            {"id": str(uuid.uuid4()), "bank_name": "Bank BRI", "account_number": "018501087965504", "account_holder": "Walidy Rahman Hakim", "is_active": True},
            {"id": str(uuid.uuid4()), "bank_name": "Bank Muamalat", "account_number": "5420013456", "account_holder": "Walidy Rahman Hakim", "is_active": True},
            {"id": str(uuid.uuid4()), "bank_name": "Bank BSI", "account_number": "7327901980", "account_holder": "Walidy Rahman Hakim", "is_active": True}
        ]
        await db.bank_accounts.insert_many(banks)
    
    return {"message": "System initialized", "admin_email": "admin@majenangwedding.com", "admin_password": "admin123"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
