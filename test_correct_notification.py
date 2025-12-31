#!/usr/bin/env python3

import requests
import json
from datetime import datetime, date, timedelta

def test_notification_with_correct_mua():
    base_url = "https://weddingmgmt.preview.emergentagent.com"
    
    # Login as MUA
    mua_login_response = requests.post(f"{base_url}/api/auth/login", json={
        "email": "mua@majenangwedding.com",
        "password": "mua123"
    })
    
    if mua_login_response.status_code != 200:
        print(f"MUA login failed: {mua_login_response.status_code}")
        return
    
    mua_token = mua_login_response.json()['access_token']
    mua_user = mua_login_response.json()['user']
    mua_id = mua_user['id']
    print(f"MUA ID: {mua_id}")
    
    mua_headers = {'Authorization': f'Bearer {mua_token}', 'Content-Type': 'application/json'}
    
    # Create a new package as this MUA
    package_data = {
        "name": "Notification Test Package",
        "description": "Package for testing notification flow",
        "price": 6000000,
        "duration_hours": 8,
        "includes": ["Makeup pengantin", "Hairdo", "Touch up", "Foto session"]
    }
    
    package_response = requests.post(f"{base_url}/api/packages", 
                                   json=package_data, 
                                   headers=mua_headers)
    
    print(f"Package creation: {package_response.status_code}")
    if package_response.status_code != 200:
        print(f"Package creation failed: {package_response.text}")
        return
    
    package_id = package_response.json()['id']
    print(f"Created package ID: {package_id}")
    
    # Get MUA's current notification count
    before_response = requests.get(f"{base_url}/api/notifications/unread-count", headers=mua_headers)
    before_count = 0
    if before_response.status_code == 200:
        before_count = before_response.json()['count']
        print(f"Unread notifications before: {before_count}")
    
    # Login as customer
    customer_login_response = requests.post(f"{base_url}/api/auth/login", json={
        "email": "customer@test.com",
        "password": "customer123"
    })
    
    if customer_login_response.status_code != 200:
        print(f"Customer login failed: {customer_login_response.status_code}")
        return
    
    customer_token = customer_login_response.json()['access_token']
    customer_headers = {'Authorization': f'Bearer {customer_token}', 'Content-Type': 'application/json'}
    
    # Create a booking with the new package
    unique_date = (date.today() + timedelta(days=150)).isoformat()
    booking_data = {
        "package_id": package_id,
        "wedding_date": unique_date,
        "notes": "Test booking for notification flow with correct MUA"
    }
    
    booking_response = requests.post(f"{base_url}/api/bookings", 
                                   json=booking_data, 
                                   headers=customer_headers)
    
    print(f"Booking creation: {booking_response.status_code}")
    if booking_response.status_code == 200:
        print(f"Created booking for {unique_date}")
        
        # Check MUA's notifications again
        after_response = requests.get(f"{base_url}/api/notifications/unread-count", headers=mua_headers)
        if after_response.status_code == 200:
            after_count = after_response.json()['count']
            print(f"Unread notifications after: {after_count}")
            
            if after_count > before_count:
                print(f"✅ Notification created! Count increased from {before_count} to {after_count}")
                
                # Get the notifications to see the content
                notifications_response = requests.get(f"{base_url}/api/notifications", headers=mua_headers)
                if notifications_response.status_code == 200:
                    notifications = notifications_response.json()
                    print(f"Latest notifications:")
                    for notif in notifications[:2]:
                        print(f"  - {notif['title']}: {notif['message']}")
            else:
                print(f"❌ No new notification. Count stayed at {after_count}")
    else:
        print(f"Booking failed: {booking_response.text}")

if __name__ == "__main__":
    test_notification_with_correct_mua()