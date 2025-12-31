#!/usr/bin/env python3

import requests
import json

def debug_mua_package_relationship():
    base_url = "https://weddingmgmt.preview.emergentagent.com"
    
    # Get packages and check MUA IDs
    packages_response = requests.get(f"{base_url}/api/packages")
    if packages_response.status_code == 200:
        packages = packages_response.json()
        print(f"Found {len(packages)} packages")
        
        for i, package in enumerate(packages[:3]):  # Check first 3 packages
            print(f"\nPackage {i+1}:")
            print(f"  ID: {package['id']}")
            print(f"  Name: {package['name']}")
            print(f"  MUA ID: {package['mua_id']}")
            
            if 'mua_profile' in package and package['mua_profile']:
                print(f"  MUA Profile User ID: {package['mua_profile']['user_id']}")
                print(f"  MUA Business Name: {package['mua_profile']['business_name']}")
    
    # Login as MUA and check their user ID
    mua_login_response = requests.post(f"{base_url}/api/auth/login", json={
        "email": "mua@majenangwedding.com",
        "password": "mua123"
    })
    
    if mua_login_response.status_code == 200:
        mua_user = mua_login_response.json()['user']
        print(f"\nMUA User ID from login: {mua_user['id']}")
        
        # Get MUA profile
        mua_token = mua_login_response.json()['access_token']
        mua_headers = {'Authorization': f'Bearer {mua_token}', 'Content-Type': 'application/json'}
        
        profile_response = requests.get(f"{base_url}/api/mua/profile", headers=mua_headers)
        if profile_response.status_code == 200:
            profile = profile_response.json()
            print(f"MUA Profile User ID: {profile['user_id']}")
            print(f"MUA Profile ID: {profile['id']}")

if __name__ == "__main__":
    debug_mua_package_relationship()