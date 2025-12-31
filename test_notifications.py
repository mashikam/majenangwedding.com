#!/usr/bin/env python3

import requests
import json
from datetime import datetime, date, timedelta

def test_notification_flow():
    base_url = "https://weddingmgmt.preview.emergentagent.com"
    
    # Login as MUA to check notifications
    mua_login_response = requests.post(f"{base_url}/api/auth/login", json={
        "email": "mua@majenangwedding.com",
        "password": "mua123"
    })
    
    if mua_login_response.status_code != 200:
        print(f"MUA login failed: {mua_login_response.status_code}")
        return
    
    mua_token = mua_login_response.json()['access_token']
    mua_headers = {'Authorization': f'Bearer {mua_token}', 'Content-Type': 'application/json'}
    
    # Get MUA's current notification count
    before_response = requests.get(f"{base_url}/api/notifications/unread-count", headers=mua_headers)
    print(f"Before notifications: {before_response.status_code}")
    if before_response.status_code == 200:
        before_count = before_response.json()['count']
        print(f"Unread notifications before: {before_count}")
    
    # Get all notifications to see what's there
    notifications_response = requests.get(f"{base_url}/api/notifications", headers=mua_headers)
    if notifications_response.status_code == 200:
        notifications = notifications_response.json()
        print(f"Total notifications: {len(notifications)}")
        for notif in notifications[:3]:  # Show first 3
            print(f"  - {notif['title']}: {notif['message']} (read: {notif['is_read']})")
    
    # Login as customer and create a new booking
    customer_login_response = requests.post(f"{base_url}/api/auth/login", json={
        "email": "customer@test.com",
        "password": "customer123"
    })
    
    if customer_login_response.status_code != 200:
        print(f"Customer login failed: {customer_login_response.status_code}")
        return
    
    customer_token = customer_login_response.json()['access_token']
    customer_headers = {'Authorization': f'Bearer {customer_token}', 'Content-Type': 'application/json'}
    
    # Get packages
    packages_response = requests.get(f"{base_url}/api/packages")
    if packages_response.status_code == 200:
        packages = packages_response.json()
        if packages:
            package_id = packages[0]['id']
            
            # Create a new booking with a unique date
            unique_date = (date.today() + timedelta(days=120)).isoformat()
            booking_data = {
                "package_id": package_id,
                "wedding_date": unique_date,
                "notes": "Test booking for notification flow"
            }
            
            booking_response = requests.post(f"{base_url}/api/bookings", 
                                           json=booking_data, 
                                           headers=customer_headers)
            
            print(f"New booking creation: {booking_response.status_code}")
            if booking_response.status_code == 200:
                print(f"Created booking for {unique_date}")
                
                # Check MUA's notifications again
                after_response = requests.get(f"{base_url}/api/notifications/unread-count", headers=mua_headers)
                if after_response.status_code == 200:
                    after_count = after_response.json()['count']
                    print(f"Unread notifications after: {after_count}")
                    
                    if after_count > before_count:
                        print(f"✅ Notification created! Count increased from {before_count} to {after_count}")
                    else:
                        print(f"❌ No new notification. Count stayed at {after_count}")
                        
                        # Get latest notifications to debug
                        latest_notifications = requests.get(f"{base_url}/api/notifications", headers=mua_headers)
                        if latest_notifications.status_code == 200:
                            latest = latest_notifications.json()
                            print(f"Latest notifications ({len(latest)}):")
                            for notif in latest[:5]:
                                print(f"  - {notif['title']}: {notif['message']} (read: {notif['is_read']})")
            else:
                print(f"Booking failed: {booking_response.text}")

if __name__ == "__main__":
    test_notification_flow()