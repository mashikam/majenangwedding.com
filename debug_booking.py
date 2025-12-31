#!/usr/bin/env python3

import requests
import json
from datetime import datetime, date, timedelta

def debug_booking():
    base_url = "https://weddingmgmt.preview.emergentagent.com"
    
    # Login as customer
    login_response = requests.post(f"{base_url}/api/auth/login", json={
        "email": "customer_084213@test.com",  # Use the customer created in tests
        "password": "password123"
    })
    
    if login_response.status_code != 200:
        print(f"Login failed: {login_response.status_code}")
        print(login_response.text)
        return
    
    token = login_response.json()['access_token']
    headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}
    
    # Get packages
    packages_response = requests.get(f"{base_url}/api/packages")
    if packages_response.status_code != 200:
        print(f"Failed to get packages: {packages_response.status_code}")
        return
    
    packages = packages_response.json()
    if not packages:
        print("No packages available")
        return
    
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
    
    booking_response = requests.post(f"{base_url}/api/bookings", 
                                   json=booking_data, 
                                   headers=headers)
    
    print(f"Booking response status: {booking_response.status_code}")
    print(f"Booking response: {booking_response.text}")

if __name__ == "__main__":
    debug_booking()