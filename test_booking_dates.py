#!/usr/bin/env python3

import requests
import json
from datetime import datetime, date, timedelta

def test_booking_with_different_dates():
    base_url = "https://weddingmgmt.preview.emergentagent.com"
    
    # Login as customer
    customer_login_response = requests.post(f"{base_url}/api/auth/login", json={
        "email": "customer@test.com",
        "password": "customer123"
    })
    
    if customer_login_response.status_code != 200:
        print(f"Customer login failed: {customer_login_response.status_code}")
        return
    
    customer_token = customer_login_response.json()['access_token']
    headers = {'Authorization': f'Bearer {customer_token}', 'Content-Type': 'application/json'}
    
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
    
    # Try different dates
    for days_ahead in range(10, 20):  # Try dates 10-20 days from now
        future_date = (date.today() + timedelta(days=days_ahead)).isoformat()
        booking_data = {
            "package_id": package_id,
            "wedding_date": future_date,
            "notes": f"Test booking for {future_date}"
        }
        
        booking_response = requests.post(f"{base_url}/api/bookings", 
                                       json=booking_data, 
                                       headers=headers)
        
        print(f"Date {future_date}: Status {booking_response.status_code}")
        if booking_response.status_code == 200:
            print(f"✅ Successfully created booking for {future_date}")
            booking_id = booking_response.json()['id']
            print(f"Booking ID: {booking_id}")
            break
        else:
            print(f"❌ Failed: {booking_response.text}")

if __name__ == "__main__":
    test_booking_with_different_dates()