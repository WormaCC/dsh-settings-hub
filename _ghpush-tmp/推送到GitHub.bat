@echo off
chcp 65001 >nul
echo ============================================================
echo   Push DSH Settings Hub to GitHub
echo   Repo: https://github.com/WormaCC/dsh-settings-hub
echo ============================================================
echo.
echo  When Git asks for credentials:
echo    Username: WormaCC
echo    Password: ^<your GitHub Personal Access Token^>
echo  (The token is NOT echoed and NOT saved by this script.)
echo.
pause

cd /d "D:\Users\user_dGqE7Im19\Documents\AI\插件开发\DSH设置界面扩展"
git push -u origin main

echo.
if %ERRORLEVEL% EQU 0 (
  echo [OK] Push succeeded. Now create the Release at:
  echo      https://github.com/WormaCC/dsh-settings-hub/releases/new
) else (
  echo [FAILED] Push did not succeed. Check the message above.
)
pause
