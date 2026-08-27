#!/usr/bin/env python3
"""Deploy CPI frontend dist to VPS via SFTP."""
import os, sys, paramiko, stat
from pathlib import Path

HOST = os.environ.get('CPI_VPS_HOST', '72.61.198.237')
PORT = 22
USER = os.environ.get('CPI_VPS_USER', 'root')
PASSWORD = os.environ.get('CPI_VPS_PASSWORD')
if not PASSWORD: sys.exit('❌ Définir CPI_VPS_PASSWORD dans l\'environnement.')
LOCAL_DIR = Path(__file__).parent / 'dist' / 'apps' / 'web'
REMOTE_DIR = '/var/www/cpi'

def upload_dir(sftp, local_path, remote_path):
    try:
        sftp.stat(remote_path)
    except FileNotFoundError:
        sftp.mkdir(remote_path)
    total = 0
    for item in local_path.iterdir():
        r = remote_path + '/' + item.name
        if item.is_dir():
            total += upload_dir(sftp, item, r)
        else:
            sftp.put(str(item), r)
            total += 1
            if total % 200 == 0:
                print(f'  {total} files uploaded…')
    return total

print(f'Connecting to {HOST}…')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, PORT, USER, PASSWORD, timeout=30)
sftp = ssh.open_sftp()

print(f'Uploading {LOCAL_DIR} → {REMOTE_DIR}')
total = upload_dir(sftp, LOCAL_DIR, REMOTE_DIR)
sftp.close()
ssh.close()
print(f'✅ DEPLOY COMPLETE — {total} files uploaded to {REMOTE_DIR}')
print(f'Live at: https://cpi-chues.com')
