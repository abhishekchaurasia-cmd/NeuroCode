#!/bin/bash

# NeuroCode 3D Deployment Script for Vercel
# This script prepares your project for deployment to Vercel

echo "🚀 NeuroCode 3D Deployment Script for Vercel"
echo "============================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install Node.js which includes npm."
    exit 1
fi

echo "✅ Node.js and npm are installed"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"

# Build the project
echo "🔨 Building the project..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed"
    exit 1
fi

echo "✅ Build completed successfully"

# Check if Vercel CLI is installed
if command -v vercel &> /dev/null; then
    echo "✅ Vercel CLI is installed"
    
    # Ask user if they want to deploy now
    read -p "🚀 Deploy to Vercel now? (y/n): " -n 1 -r
    echo
    
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        # Deploy to Vercel
        echo "☁️  Deploying to Vercel..."
        vercel --prod
    else
        echo "ℹ️  To deploy manually, run: vercel --prod"
    fi
else
    echo "⚠️  Vercel CLI is not installed"
    echo "💡 Install it with: npm i -g vercel"
    echo "💡 Then run: vercel --prod to deploy"
fi

echo ""
echo "🎉 Deployment preparation complete!"
echo "📋 Next steps:"
echo "   1. Make sure you have committed all your changes: git add . && git commit -m 'Deploy to Vercel'"
echo "   2. Push to your repository: git push origin main"
echo "   3. Import your project on Vercel dashboard: https://vercel.com/dashboard"
echo "   4. Or install Vercel CLI and run: vercel --prod"