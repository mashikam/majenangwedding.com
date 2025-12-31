#!/usr/bin/env python3

import requests
import json
from datetime import datetime, date, timedelta

def debug_notification_creation():
    base_url = "https://weddingmgmt.preview.emergentagent.com"
    
    # Login as admin to check all notifications
    admin_login_response = requests.post(f"{base_url}/api/auth/login", json={
        "email": "admin@majenangwedding.com",
        "password": "admin123"
    })
    
    if admin_login_response.status_code != 200:
        print(f"Admin login failed: {admin_login_response.status_code}")
        return
    
    admin_token = admin_login_response.json()['access_token']
    admin_headers = {'Authorization': f'Bearer {admin_token}', 'Content-Type': 'application/json'}
    
    # Get admin notifications
    admin_notifications_response = requests.get(f"{base_url}/api/notifications", headers=admin_headers)
    print(f"Admin notifications: {admin_notifications_response.status_code}")
    if admin_notifications_response.status_code == 200:
        admin_notifications = admin_notifications_response.json()
        print(f"Admin has {len(admin_notifications)} notifications")
    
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
    
    # Get MUA notifications
    mua_notifications_response = requests.get(f"{base_url}/api/notifications", headers=mua_headers)
    print(f"MUA notifications: {mua_notifications_response.status_code}")
    if mua_notifications_response.status_code == 200:
        mua_notifications = mua_notifications_response.json()
        print(f"MUA has {len(mua_notifications)} notifications")
        for notif in mua_notifications:
            print(f"  - {notif['title']}: {notif['message']}")
    
    # Login as customer
    customer_login_response = requests.post(f"{base_url}/api/auth/login", json={
        "email": "customer@test.com",
        "password": "customer123"
    })
    
    if customer_login_response.status_code != 200:
        print(f"Customer login failed: {customer_login_response.status_code}")
        return
    
    customer_token = customer_login_response.json()['access_token']
    customer_user = customer_login_response.json()['user']
    customer_id = customer_user['id']
    print(f"Customer ID: {customer_id}")
    
    customer_headers = {'Authorization': f'Bearer {customer_token}', 'Content-Type': 'application/json'}
    
    # Get customer notifications
    customer_notifications_response = requests.get(f"{base_url}/api/notifications", headers=customer_headers)
    print(f"Customer notifications: {customer_notifications_response.status_code}")
    if customer_notifications_response.status_code == 200:
        customer_notifications = customer_notifications_response.json()
        print(f"Customer has {len(customer_notifications)} notifications")
        for notif in customer_notifications:
            print(f"  - {notif['title']}: {notif['message']}")

if __name__ == "__main__":
    debug_notification_creation()