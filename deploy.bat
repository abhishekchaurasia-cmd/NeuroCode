@echo off
title NeuroCode 3D Deployment Script for Vercel

echo 🚀 NeuroCode 3D Deployment Script for Vercel
echo ============================================

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install Node.js which includes npm.
    pause
    exit /b 1
)

echo ✅ Node.js and npm are installed

REM Install dependencies
echo 📦 Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)

echo ✅ Dependencies installed successfully

REM Build the project
echo 🔨 Building the project...
call npm run build
if %errorlevel% neq 0 (
    echo ❌ Build failed
    pause
    exit /b 1
)

echo ✅ Build completed successfully

REM Check if Vercel CLI is installed
vercel --version >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Vercel CLI is installed
    set /p choice="🚀 Deploy to Vercel now? (y/n): "
    if /i "%choice%"=="y" (
        echo ☁️  Deploying to Vercel...
        call vercel --prod
    ) else (
        echo ℹ️  To deploy manually, run: vercel --prod
    )
) else (
    echo ⚠️  Vercel CLI is not installed
    echo 💡 Install it with: npm i -g vercel
    echo 💡 Then run: vercel --prod to deploy
)

echo.
echo 🎉 Deployment preparation complete!
echo 📋 Next steps:
echo    1. Make sure you have committed all your changes: git add . && git commit -m "Deploy to Vercel"
echo    2. Push to your repository: git push origin main
echo    3. Import your project on Vercel dashboard: https://vercel.com/dashboard
echo    4. Or install Vercel CLI and run: vercel --prod

pause