#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime, date, timedelta

class WeddingPlannerAPITester:
    def __init__(self, base_url="https://weddingmgmt.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.admin_token = None
        self.mua_token = None
        self.customer_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test_name": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                self.log_test(name, False, f"Expected {expected_status}, got {response.status_code}")
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_system_initialization(self):
        """Test system initialization"""
        print("\n🔧 Testing System Initialization...")
        success, response = self.run_test(
            "System Initialization",
            "POST",
            "init",
            200
        )
        return success

    def test_admin_login(self):
        """Test admin login"""
        print("\n👤 Testing Admin Authentication...")
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@majenangwedding.com", "password": "admin123"}
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            return True
        return False

    def test_mua_login(self):
        """Test MUA login with existing credentials"""
        print("\n💄 Testing MUA Authentication...")
        success, response = self.run_test(
            "MUA Login",
            "POST",
            "auth/login",
            200,
            data={"email": "mua@majenangwedding.com", "password": "mua123"}
        )
        if success and 'access_token' in response:
            self.mua_token = response['access_token']
            return True
        return False

    def test_customer_registration(self):
        """Test customer registration"""
        print("\n📝 Testing Customer Registration...")
        timestamp = datetime.now().strftime('%H%M%S')
        success, response = self.run_test(
            "Customer Registration",
            "POST",
            "auth/register",
            200,
            data={
                "email": f"customer_{timestamp}@test.com",
                "password": "password123",
                "full_name": f"Test Customer {timestamp}",
                "phone": f"08123456{timestamp}",
                "role": "customer"
            }
        )
        if success and 'access_token' in response:
            self.customer_token = response['access_token']
            return True
        return False

    def test_mua_registration(self):
        """Test MUA registration"""
        print("\n💄 Testing MUA Registration...")
        timestamp = datetime.now().strftime('%H%M%S')
        success, response = self.run_test(
            "MUA Registration",
            "POST",
            "auth/register",
            200,
            data={
                "email": f"mua_{timestamp}@test.com",
                "password": "password123",
                "full_name": f"Test MUA {timestamp}",
                "phone": f"08123456{timestamp}",
                "role": "mua"
            }
        )
        if success and 'access_token' in response:
            self.mua_token = response['access_token']
            return True
        return False

    def test_bank_accounts(self):
        """Test bank accounts endpoint"""
        print("\n🏦 Testing Bank Accounts...")
        success, response = self.run_test(
            "Get Bank Accounts",
            "GET",
            "bank-accounts",
            200
        )
        if success and isinstance(response, list) and len(response) > 0:
            self.log_test("Bank Accounts Available", True, f"Found {len(response)} bank accounts")
            return True
        else:
            self.log_test("Bank Accounts Available", False, "No bank accounts found")
            return False

    def test_packages_crud(self):
        """Test package CRUD operations"""
        print("\n📦 Testing Package CRUD...")
        
        if not self.mua_token:
            self.log_test("Package CRUD", False, "No MUA token available")
            return False

        headers = {'Authorization': f'Bearer {self.mua_token}'}
        
        # Create package
        package_data = {
            "name": "Test Wedding Package",
            "description": "Complete wedding makeup package for testing",
            "price": 5000000,
            "duration_hours": 8,
            "includes": ["Makeup pengantin", "Hairdo", "Touch up", "Kostum 2 pasang"]
        }
        
        success, response = self.run_test(
            "Create Package",
            "POST",
            "packages",
            200,
            data=package_data,
            headers=headers
        )
        
        if not success:
            return False
            
        package_id = response.get('id')
        if not package_id:
            self.log_test("Package Creation", False, "No package ID returned")
            return False

        # Get packages
        success, response = self.run_test(
            "Get All Packages",
            "GET",
            "packages",
            200
        )
        
        if success and isinstance(response, list):
            self.log_test("Packages List", True, f"Found {len(response)} packages")
        else:
            self.log_test("Packages List", False, "Failed to get packages list")
            return False

        # Get specific package
        success, response = self.run_test(
            "Get Package Detail",
            "GET",
            f"packages/{package_id}",
            200
        )
        
        return success

    def test_booking_flow(self):
        """Test complete booking flow"""
        print("\n📅 Testing Booking Flow...")
        
        if not self.customer_token:
            self.log_test("Booking Flow", False, "No customer token available")
            return False

        headers = {'Authorization': f'Bearer {self.customer_token}'}
        
        # First get available packages
        success, packages = self.run_test(
            "Get Packages for Booking",
            "GET",
            "packages",
            200
        )
        
        if not success or not packages or len(packages) == 0:
            self.log_test("Booking Flow", False, "No packages available for booking")
            return False

        package_id = packages[0]['id']
        
        # Create booking
        booking_date = (date.today() + timedelta(days=30 + self.tests_run)).isoformat()  # Use unique dates based on test count
        booking_data = {
            "package_id": package_id,
            "wedding_date": booking_date,
            "notes": "Test booking for automated testing"
        }
        
        success, response = self.run_test(
            "Create Booking",
            "POST",
            "bookings",
            200,
            data=booking_data,
            headers=headers
        )
        
        if not success:
            return False
            
        booking_id = response.get('id')
        if not booking_id:
            self.log_test("Booking Creation", False, "No booking ID returned")
            return False

        # Get bookings
        success, response = self.run_test(
            "Get Customer Bookings",
            "GET",
            "bookings",
            200,
            headers=headers
        )
        
        return success

    def test_admin_stats(self):
        """Test admin statistics"""
        print("\n📊 Testing Admin Statistics...")
        
        if not self.admin_token:
            self.log_test("Admin Stats", False, "No admin token available")
            return False

        headers = {'Authorization': f'Bearer {self.admin_token}'}
        
        success, response = self.run_test(
            "Get Admin Stats",
            "GET",
            "admin/stats",
            200,
            headers=headers
        )
        
        if success and isinstance(response, dict):
            required_fields = ['total_customers', 'total_muas', 'total_bookings', 'total_revenue']
            missing_fields = [field for field in required_fields if field not in response]
            
            if not missing_fields:
                self.log_test("Admin Stats Fields", True, f"All required fields present: {required_fields}")
                return True
            else:
                self.log_test("Admin Stats Fields", False, f"Missing fields: {missing_fields}")
                return False
        
        return False

    def test_anti_double_booking(self):
        """Test anti-double booking logic"""
        print("\n🚫 Testing Anti-Double Booking...")
        
        if not self.customer_token:
            self.log_test("Anti-Double Booking", False, "No customer token available")
            return False

        headers = {'Authorization': f'Bearer {self.customer_token}'}
        
        # Get available packages
        success, packages = self.run_test(
            "Get Packages for Double Booking Test",
            "GET",
            "packages",
            200
        )
        
        if not success or not packages:
            self.log_test("Anti-Double Booking", False, "No packages available")
            return False

        package_id = packages[0]['id']
        booking_date = (date.today() + timedelta(days=60 + self.tests_run)).isoformat()  # Use unique dates based on test count
        
        # First booking
        booking_data = {
            "package_id": package_id,
            "wedding_date": booking_date,
            "notes": "First booking for double booking test"
        }
        
        success, response = self.run_test(
            "First Booking for Same Date",
            "POST",
            "bookings",
            200,
            data=booking_data,
            headers=headers
        )
        
        if not success:
            return False

        # Try second booking for same date (should fail)
        booking_data["notes"] = "Second booking for same date (should fail)"
        
        success, response = self.run_test(
            "Second Booking Same Date (Should Fail)",
            "POST",
            "bookings",
            400,  # Should return 400 for conflict
            data=booking_data,
            headers=headers
        )
        
        # In this case, success means it correctly rejected the double booking
        return success

    def test_admin_package_management(self):
        """Test admin package creation APIs"""
        print("\n📦 Testing Admin Package Management...")
        
        if not self.admin_token:
            self.log_test("Admin Package Management", False, "No admin token available")
            return False

        headers = {'Authorization': f'Bearer {self.admin_token}'}
        
        # Test GET /api/admin/muas
        success, muas_response = self.run_test(
            "Get All MUAs for Admin",
            "GET",
            "admin/muas",
            200,
            headers=headers
        )
        
        if not success:
            return False
            
        if not isinstance(muas_response, list):
            self.log_test("MUAs List Format", False, "Response is not a list")
            return False
            
        if len(muas_response) == 0:
            self.log_test("MUAs Available", False, "No MUAs found for admin to create packages")
            return False
            
        mua_id = muas_response[0]['id']
        self.log_test("MUAs Available", True, f"Found {len(muas_response)} MUAs")
        
        # Test POST /api/admin/packages
        package_data = {
            "mua_id": mua_id,
            "name": "Admin Created Package",
            "description": "Package created by admin for testing",
            "price": 7500000,
            "duration_hours": 10,
            "includes": ["Full bridal makeup", "Hairdo", "Touch up", "3 costume changes", "Photography assistance"]
        }
        
        success, package_response = self.run_test(
            "Admin Create Package",
            "POST",
            "admin/packages",
            200,
            data=package_data,
            headers=headers
        )
        
        if success and 'id' in package_response:
            self.log_test("Admin Package Creation", True, f"Package created with ID: {package_response['id']}")
            return True
        else:
            self.log_test("Admin Package Creation", False, "Failed to create package or no ID returned")
            return False

    def test_notification_system(self):
        """Test notification system APIs"""
        print("\n🔔 Testing Notification System...")
        
        if not self.admin_token:
            self.log_test("Notification System", False, "No admin token available")
            return False

        headers = {'Authorization': f'Bearer {self.admin_token}'}
        
        # Test GET /api/notifications
        success, notifications_response = self.run_test(
            "Get Notifications",
            "GET",
            "notifications",
            200,
            headers=headers
        )
        
        if not success:
            return False
            
        if not isinstance(notifications_response, list):
            self.log_test("Notifications Format", False, "Response is not a list")
            return False
            
        self.log_test("Get Notifications", True, f"Found {len(notifications_response)} notifications")
        
        # Test GET /api/notifications/unread-count
        success, count_response = self.run_test(
            "Get Unread Count",
            "GET",
            "notifications/unread-count",
            200,
            headers=headers
        )
        
        if not success:
            return False
            
        if not isinstance(count_response, dict) or 'count' not in count_response:
            self.log_test("Unread Count Format", False, "Response missing count field")
            return False
            
        self.log_test("Get Unread Count", True, f"Unread count: {count_response['count']}")
        
        # Test PUT /api/notifications/mark-all-read
        success, mark_all_response = self.run_test(
            "Mark All Notifications Read",
            "PUT",
            "notifications/mark-all-read",
            200,
            headers=headers
        )
        
        if not success:
            return False
            
        self.log_test("Mark All Read", True, "Successfully marked all notifications as read")
        
        # Test individual notification mark as read if notifications exist
        if len(notifications_response) > 0:
            notification_id = notifications_response[0]['id']
            success, mark_read_response = self.run_test(
                "Mark Single Notification Read",
                "PUT",
                f"notifications/{notification_id}/read",
                200,
                headers=headers
            )
            
            if success:
                self.log_test("Mark Single Read", True, f"Marked notification {notification_id} as read")
            else:
                self.log_test("Mark Single Read", False, "Failed to mark single notification as read")
                return False
        
        return True

    def test_review_with_photos(self):
        """Test review system with photo upload"""
        print("\n⭐ Testing Review System with Photos...")
        
        # First create a customer and booking to review
        if not self.customer_token:
            self.log_test("Review System", False, "No customer token available")
            return False

        customer_headers = {'Authorization': f'Bearer {self.customer_token}'}
        
        # Get customer's bookings
        success, bookings_response = self.run_test(
            "Get Customer Bookings for Review",
            "GET",
            "bookings",
            200,
            headers=customer_headers
        )
        
        if not success or not isinstance(bookings_response, list) or len(bookings_response) == 0:
            self.log_test("Review System", False, "No bookings available to review")
            return False
            
        booking_id = bookings_response[0]['id']
        
        # Test POST /api/reviews
        review_data = {
            "booking_id": booking_id,
            "rating": 5,
            "comment": "Excellent service! Very professional and the makeup was perfect for my wedding day."
        }
        
        success, review_response = self.run_test(
            "Create Review",
            "POST",
            "reviews",
            200,
            data=review_data,
            headers=customer_headers
        )
        
        if not success:
            return False
            
        if 'id' not in review_response:
            self.log_test("Review Creation", False, "No review ID returned")
            return False
            
        review_id = review_response['id']
        self.log_test("Review Creation", True, f"Review created with ID: {review_id}")
        
        # Note: Testing actual file upload would require multipart/form-data
        # For now, we'll test the endpoint exists and returns proper error for missing files
        try:
            import requests
            url = f"{self.base_url}/api/reviews/{review_id}/upload-images"
            response = requests.post(url, headers=customer_headers, timeout=30)
            
            # Should return 422 for missing files, not 404 for missing endpoint
            if response.status_code in [422, 400]:
                self.log_test("Review Photo Upload Endpoint", True, "Endpoint exists and validates input")
            else:
                self.log_test("Review Photo Upload Endpoint", False, f"Unexpected status: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Review Photo Upload Endpoint", False, f"Exception: {str(e)}")
            return False
        
        return True

    def test_report_download_apis(self):
        """Test report download APIs"""
        print("\n📊 Testing Report Download APIs...")
        
        if not self.admin_token:
            self.log_test("Report Download", False, "No admin token available")
            return False

        headers = {'Authorization': f'Bearer {self.admin_token}'}
        
        # Get MUAs to test report download
        success, muas_response = self.run_test(
            "Get MUAs for Report",
            "GET",
            "admin/muas",
            200,
            headers=headers
        )
        
        if not success or not isinstance(muas_response, list) or len(muas_response) == 0:
            self.log_test("Report Download", False, "No MUAs available for report testing")
            return False
            
        mua_id = muas_response[0]['id']
        
        # Test PDF report download
        try:
            import requests
            url = f"{self.base_url}/api/reports/mua/{mua_id}/pdf"
            response = requests.get(url, headers=headers, timeout=30)
            
            if response.status_code == 200:
                content_type = response.headers.get('content-type', '')
                if 'pdf' in content_type.lower():
                    self.log_test("PDF Report Download", True, "PDF report generated successfully")
                else:
                    self.log_test("PDF Report Download", False, f"Wrong content type: {content_type}")
                    return False
            else:
                self.log_test("PDF Report Download", False, f"Status: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("PDF Report Download", False, f"Exception: {str(e)}")
            return False
        
        # Test Excel report download
        try:
            url = f"{self.base_url}/api/reports/mua/{mua_id}/excel"
            response = requests.get(url, headers=headers, timeout=30)
            
            if response.status_code == 200:
                content_type = response.headers.get('content-type', '')
                if 'excel' in content_type.lower() or 'spreadsheet' in content_type.lower():
                    self.log_test("Excel Report Download", True, "Excel report generated successfully")
                else:
                    self.log_test("Excel Report Download", False, f"Wrong content type: {content_type}")
                    return False
            else:
                self.log_test("Excel Report Download", False, f"Status: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Excel Report Download", False, f"Exception: {str(e)}")
            return False
        
        return True

    def test_notification_creation_flow(self):
        """Test that notifications are created when bookings are made"""
        print("\n🔔 Testing Notification Creation Flow...")
        
        if not self.customer_token or not self.mua_token:
            self.log_test("Notification Creation Flow", False, "Missing customer or MUA tokens")
            return False

        customer_headers = {'Authorization': f'Bearer {self.customer_token}'}
        mua_headers = {'Authorization': f'Bearer {self.mua_token}'}
        
        # First, create a package as the MUA so we have a package from the correct MUA
        package_data = {
            "name": "Notification Test Package",
            "description": "Package for testing notification flow",
            "price": 6000000,
            "duration_hours": 8,
            "includes": ["Makeup pengantin", "Hairdo", "Touch up", "Foto session"]
        }
        
        success, package_response = self.run_test(
            "Create Package for Notification Test",
            "POST",
            "packages",
            200,
            data=package_data,
            headers=mua_headers
        )
        
        if not success or 'id' not in package_response:
            self.log_test("Notification Creation Flow", False, "Failed to create test package")
            return False
            
        package_id = package_response['id']
        
        # Get MUA's notification count before booking
        success, before_count = self.run_test(
            "MUA Notifications Before Booking",
            "GET",
            "notifications/unread-count",
            200,
            headers=mua_headers
        )
        
        if not success:
            return False
            
        before_unread = before_count.get('count', 0)
        
        # Create a booking with the MUA's package (this should trigger notifications)
        future_date = (date.today() + timedelta(days=150)).isoformat()  # Use 150 days ahead to avoid conflicts
        
        booking_data = {
            "package_id": package_id,
            "wedding_date": future_date,
            "notes": "Test booking for notification flow"
        }
        
        success, booking_response = self.run_test(
            "Create Booking for Notification",
            "POST",
            "bookings",
            200,
            data=booking_data,
            headers=customer_headers
        )
        
        if not success:
            return False
        
        # Check if MUA received notification
        success, after_count = self.run_test(
            "MUA Notifications After Booking",
            "GET",
            "notifications/unread-count",
            200,
            headers=mua_headers
        )
        
        if not success:
            return False
            
        after_unread = after_count.get('count', 0)
        
        if after_unread > before_unread:
            self.log_test("Notification Creation", True, f"Notification count increased from {before_unread} to {after_unread}")
            return True
        else:
            self.log_test("Notification Creation", False, f"No new notifications (before: {before_unread}, after: {after_unread})")
            return False

    def test_package_image_upload(self):
        """Test package image upload functionality for MUA and Admin"""
        print("\n📸 Testing Package Image Upload...")
        
        if not self.mua_token or not self.admin_token:
            self.log_test("Package Image Upload", False, "Missing MUA or admin tokens")
            return False

        mua_headers = {'Authorization': f'Bearer {self.mua_token}'}
        admin_headers = {'Authorization': f'Bearer {self.admin_token}'}
        
        # First create a package as MUA to test image upload
        package_data = {
            "name": "Image Upload Test Package",
            "description": "Package for testing image upload functionality",
            "price": 4500000,
            "duration_hours": 6,
            "includes": ["Makeup pengantin", "Hairdo", "Touch up"]
        }
        
        success, package_response = self.run_test(
            "Create Package for Image Upload",
            "POST",
            "packages",
            200,
            data=package_data,
            headers=mua_headers
        )
        
        if not success or 'id' not in package_response:
            self.log_test("Package Image Upload", False, "Failed to create test package")
            return False
            
        package_id = package_response['id']
        
        # Test MUA image upload endpoint (without actual files - just test endpoint exists)
        try:
            import requests
            url = f"{self.base_url}/api/packages/{package_id}/upload-images"
            response = requests.post(url, headers=mua_headers, timeout=30)
            
            # Should return 422 for missing files, not 404 for missing endpoint
            if response.status_code in [422, 400]:
                self.log_test("MUA Package Image Upload Endpoint", True, "Endpoint exists and validates input")
            else:
                self.log_test("MUA Package Image Upload Endpoint", False, f"Unexpected status: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("MUA Package Image Upload Endpoint", False, f"Exception: {str(e)}")
            return False
        
        # Test MUA image delete endpoint
        try:
            url = f"{self.base_url}/api/packages/{package_id}/images/test_image.jpg"
            response = requests.delete(url, headers=mua_headers, timeout=30)
            
            # Should return 200 (image not found but endpoint works) or 404 for image not found
            if response.status_code in [200, 404]:
                self.log_test("MUA Package Image Delete Endpoint", True, "Endpoint exists and handles requests")
            else:
                self.log_test("MUA Package Image Delete Endpoint", False, f"Unexpected status: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("MUA Package Image Delete Endpoint", False, f"Exception: {str(e)}")
            return False
        
        # Test Admin image upload endpoint
        try:
            url = f"{self.base_url}/api/admin/packages/{package_id}/upload-images"
            response = requests.post(url, headers=admin_headers, timeout=30)
            
            # Should return 422 for missing files, not 404 for missing endpoint
            if response.status_code in [422, 400]:
                self.log_test("Admin Package Image Upload Endpoint", True, "Endpoint exists and validates input")
            else:
                self.log_test("Admin Package Image Upload Endpoint", False, f"Unexpected status: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Admin Package Image Upload Endpoint", False, f"Exception: {str(e)}")
            return False
        
        # Test that uploads directory exists
        try:
            import os
            uploads_dir = "/app/backend/uploads"
            if os.path.exists(uploads_dir):
                self.log_test("Uploads Directory", True, f"Uploads directory exists at {uploads_dir}")
            else:
                self.log_test("Uploads Directory", False, f"Uploads directory missing at {uploads_dir}")
                return False
        except Exception as e:
            self.log_test("Uploads Directory", False, f"Exception checking directory: {str(e)}")
            return False
        
        # Test with actual file upload (create a small test image)
        try:
            import io
            from PIL import Image
            
            # Create a small test image
            img = Image.new('RGB', (100, 100), color='red')
            img_bytes = io.BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            # Test MUA file upload
            files = {'files': ('test_image.jpg', img_bytes, 'image/jpeg')}
            url = f"{self.base_url}/api/packages/{package_id}/upload-images"
            response = requests.post(url, files=files, headers={'Authorization': f'Bearer {self.mua_token}'}, timeout=30)
            
            if response.status_code == 200:
                self.log_test("MUA Actual File Upload", True, "Successfully uploaded test image")
                
                # Try to delete the uploaded image
                response_data = response.json()
                if 'images' in response_data and len(response_data['images']) > 0:
                    uploaded_filename = response_data['images'][0]
                    delete_url = f"{self.base_url}/api/packages/{package_id}/images/{uploaded_filename}"
                    delete_response = requests.delete(delete_url, headers=mua_headers, timeout=30)
                    
                    if delete_response.status_code == 200:
                        self.log_test("MUA Actual File Delete", True, "Successfully deleted uploaded image")
                    else:
                        self.log_test("MUA Actual File Delete", False, f"Delete failed with status: {delete_response.status_code}")
                        return False
            else:
                self.log_test("MUA Actual File Upload", False, f"Upload failed with status: {response.status_code}")
                return False
                
        except ImportError:
            self.log_test("MUA Actual File Upload", False, "PIL not available for image creation")
            # This is not a critical failure, just skip the actual file test
        except Exception as e:
            self.log_test("MUA Actual File Upload", False, f"Exception during file upload: {str(e)}")
            return False
        
        return True

    def run_all_tests(self):
        """Run all tests"""
        print("🚀 Starting Wedding Planner API Tests...")
        print(f"🌐 Testing against: {self.base_url}")
        
        # Test sequence
        tests = [
            self.test_system_initialization,
            self.test_admin_login,
            self.test_mua_login,
            self.test_customer_registration,
            self.test_mua_registration,
            self.test_bank_accounts,
            self.test_packages_crud,
            self.test_admin_package_management,
            self.test_package_image_upload,
            self.test_notification_system,
            self.test_booking_flow,
            self.test_review_with_photos,
            self.test_report_download_apis,
            self.test_notification_creation_flow,
            self.test_admin_stats,
            self.test_anti_double_booking,
        ]
        
        for test in tests:
            try:
                test()
            except Exception as e:
                self.log_test(f"Exception in {test.__name__}", False, str(e))
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Tests failed: {self.tests_run - self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = WeddingPlannerAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump({
            'summary': {
                'tests_run': tester.tests_run,
                'tests_passed': tester.tests_passed,
                'success_rate': (tester.tests_passed/tester.tests_run*100) if tester.tests_run > 0 else 0,
                'timestamp': datetime.now().isoformat()
            },
            'detailed_results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())