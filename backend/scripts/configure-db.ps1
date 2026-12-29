$ErrorActionPreference = 'Stop'
$previousPassword = $env:PORTAL_SETUP_PASSWORD
try {
    $secure = Read-Host 'Enter the PostgreSQL password for the DB_USER in backend/.env' -AsSecureString
    $env:PORTAL_SETUP_PASSWORD = [System.Net.NetworkCredential]::new('', $secure).Password
    & node (Join-Path $PSScriptRoot 'configure-db.mjs')
    $result = $LASTEXITCODE
} finally {
    if ($null -eq $previousPassword) {
        Remove-Item Env:PORTAL_SETUP_PASSWORD -ErrorAction SilentlyContinue
    } else {
        $env:PORTAL_SETUP_PASSWORD = $previousPassword
    }
    $secure = $null
}
exit $result
