#!/usr/bin/env python3

import requests
import json
from datetime import datetime, date, timedelta

def debug_users():
    base_url = "https://weddingmgmt.preview.emergentagent.com"
    
    # First, let's create a MUA user if it doesn't exist
    print("Creating MUA user...")
    mua_register_response = requests.post(f"{base_url}/api/auth/register", json={
        "email": "mua@majenangwedding.com",
        "password": "mua123",
        "full_name": "Test MUA",
        "phone": "081234567890",
        "role": "mua"
    })
    
    print(f"MUA registration: {mua_register_response.status_code}")
    if mua_register_response.status_code != 200:
        print(f"MUA registration response: {mua_register_response.text}")
    
    # Try to login as MUA
    mua_login_response = requests.post(f"{base_url}/api/auth/login", json={
        "email": "mua@majenangwedding.com",
        "password": "mua123"
    })
    
    print(f"MUA login: {mua_login_response.status_code}")
    if mua_login_response.status_code == 200:
        mua_token = mua_login_response.json()['access_token']
        print("MUA login successful")
        
        # Create a package as MUA
        package_data = {
            "name": "Wedding Makeup Package",
            "description": "Complete bridal makeup service",
            "price": 5000000,
            "duration_hours": 8,
            "includes": ["Makeup pengantin", "Hairdo", "Touch up"]
        }
        
        headers = {'Authorization': f'Bearer {mua_token}', 'Content-Type': 'application/json'}
        package_response = requests.post(f"{base_url}/api/packages", 
                                       json=package_data, 
                                       headers=headers)
        print(f"Package creation: {package_response.status_code}")
        if package_response.status_code != 200:
            print(f"Package creation response: {package_response.text}")
    
    # Now create a customer
    print("\nCreating customer user...")
    customer_register_response = requests.post(f"{base_url}/api/auth/register", json={
        "email": "customer@test.com",
        "password": "customer123",
        "full_name": "Test Customer",
        "phone": "081234567891",
        "role": "customer"
    })
    
    print(f"Customer registration: {customer_register_response.status_code}")
    if customer_register_response.status_code != 200:
        print(f"Customer registration response: {customer_register_response.text}")
    
    # Try to login as customer
    customer_login_response = requests.post(f"{base_url}/api/auth/login", json={
        "email": "customer@test.com",
        "password": "customer123"
    })
    
    print(f"Customer login: {customer_login_response.status_code}")
    if customer_login_response.status_code == 200:
        customer_token = customer_login_response.json()['access_token']
        print("Customer login successful")
        
        # Get packages
        packages_response = requests.get(f"{base_url}/api/packages")
        print(f"Get packages: {packages_response.status_code}")
        
        if packages_response.status_code == 200:
            packages = packages_response.json()
            print(f"Found {len(packages)} packages")
            
            if packages:
                package_id = packages[0]['id']
                print(f"Using package: {package_id}")
                
                # Try to create booking
                tomorrow = (date.today() + timedelta(days=1)).isoformat()
                booking_data = {
                    "package_id": package_id,
                    "wedding_date": tomorrow,
                    "notes": "Test booking for debugging"
                }
                
                print(f"Booking data: {json.dumps(booking_data, indent=2)}")
                
                headers = {'Authorization': f'Bearer {customer_token}', 'Content-Type': 'application/json'}
                booking_response = requests.post(f"{base_url}/api/bookings", 
                                               json=booking_data, 
                                               headers=headers)
                
                print(f"Booking response status: {booking_response.status_code}")
                print(f"Booking response: {booking_response.text}")

if __name__ == "__main__":
    debug_users()