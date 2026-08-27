#!/usr/bin/env python3
"""Fast deploy: upload dist/apps/web to /var/www/cpi with correct permissions.
Uses a direct SSH channel pipe for the upload (more reliable than SFTP for large files).
"""
import paramiko, os, subprocess, sys

HOST     = os.environ.get('CPI_VPS_HOST', '72.61.198.237')
PORT     = 22
USER     = os.environ.get('CPI_VPS_USER', 'root')
PASSWORD = os.environ.get('CPI_VPS_PASSWORD')
if not PASSWORD: sys.exit('❌ Définir CPI_VPS_PASSWORD dans l\'environnement.')
LOCAL_TAR  = '/tmp/cpi_dist.tar.gz'
REMOTE_TAR = '/tmp/cpi_dist.tar.gz'
REMOTE_DIR = '/var/www/cpi'
LOCAL_DIST = 'dist/apps/web'

# ── 1. Package only dist/apps/web ────────────────────────────────────────────
if not os.path.isdir(LOCAL_DIST):
    print(f'❌ {LOCAL_DIST} not found. Run: npm run build --prefix apps/web')
    sys.exit(1)

print(f'📦 Packaging {LOCAL_DIST}…')
result = subprocess.run(
    ['tar', '--exclude=*.DS_Store', '--exclude=*._.', '-czf', LOCAL_TAR, '-C', LOCAL_DIST, '.'],
    capture_output=True, text=True
)
if result.returncode != 0:
    print('❌ tar error:', result.stderr[:300])
    sys.exit(1)
size_bytes = os.path.getsize(LOCAL_TAR)
size_mb    = size_bytes / 1024 / 1024
print(f'   Archive size: {size_mb:.1f} MB')

# ── 2. Connect ────────────────────────────────────────────────────────────────
print(f'🔌 Connecting to {HOST}…')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, PORT, USER, PASSWORD, timeout=30)

# ── 3. Upload via direct SSH channel pipe (avoids SFTP large-file truncation) ─
print(f'⬆️  Uploading {size_mb:.1f} MB via SSH pipe…')
transport = ssh.get_transport()
channel   = transport.open_session()
channel.exec_command(f'cat > {REMOTE_TAR}')
CHUNK = 65536  # 64 KB chunks
sent  = 0
with open(LOCAL_TAR, 'rb') as f:
    while True:
        chunk = f.read(CHUNK)
        if not chunk:
            break
        channel.sendall(chunk)
        sent += len(chunk)
        pct  = sent * 100 // size_bytes
        print(f'  {pct}%…', end='\r', flush=True)
channel.shutdown_write()
exit_status = channel.recv_exit_status()
if exit_status != 0:
    print(f'\n❌ Remote cat failed (exit {exit_status})')
    ssh.close()
    sys.exit(1)
print(f'\n   Upload done ({size_mb:.1f} MB transferred).')

# ── 4. Extract + fix permissions ──────────────────────────────────────────────
print('📂 Extracting and fixing permissions…')
cmd = (
    f'mkdir -p {REMOTE_DIR} && '
    f'tar -xzf {REMOTE_TAR} -C {REMOTE_DIR} && '
    f'rm {REMOTE_TAR} && '
    f'chown -R www-data:www-data {REMOTE_DIR} && '
    f'find {REMOTE_DIR} -type d -exec chmod 755 {{}} \\; && '
    f'find {REMOTE_DIR} -type f -exec chmod 644 {{}} \\; && '
    f'nginx -s reload && '
    f'echo "DONE $(ls {REMOTE_DIR} | wc -l) files"'
)
_, stdout, stderr = ssh.exec_command(cmd)
out = stdout.read().decode().strip()
err = stderr.read().decode().strip()
ssh.close()

if 'DONE' in out:
    print(f'✅ DEPLOY COMPLETE — {out}')
    print('   🌐 https://cpi-chues.com')
else:
    print(f'⚠️  Output: {out}')
    if err:
        print(f'   Errors: {err[:300]}')
