# Deploying NeuroCode 3D to Vercel

This guide explains how to deploy your NeuroCode 3D application to Vercel for production use.

## Prerequisites

- A Git repository (GitHub, GitLab, or Bitbucket)
- A Vercel account (sign up at [vercel.com](https://vercel.com))

## Method 1: Using Vercel CLI (Recommended)

### 1. Install Vercel CLI
```bash
npm i -g vercel
```

### 2. Login to Vercel
```bash
vercel login
```

### 3. Deploy your project
```bash
# Navigate to your project directory
cd your-project-directory

# Deploy to Vercel
vercel
```

Follow the prompts:
- Link to your Git repository (recommended for automatic deployments)
- Set the project name
- Configure the build settings (these should be detected automatically)

## Method 2: Using Git Integration

### 1. Push your code to Git
```bash
git add .
git commit -m "Ready for Vercel deployment"
git push origin main
```

### 2. Import to Vercel
- Go to [vercel.com/dashboard/new](https://vercel.com/dashboard/new)
- Click "Import Git Repository"
- Select your repository
- Vercel will automatically detect the project as a Vite/React app
- Use the default settings or customize as needed
- Click "Deploy"

## Method 3: Manual Deployment

### 1. Build your project
```bash
npm run build
```

### 2. Upload the `dist/` folder
- The build output is in the `dist/` folder
- Upload these files to your hosting provider

## Vercel Configuration

The project includes a `vercel.json` configuration file that:

- Sets up static file serving for the Vite build output
- Configures client-side routing for React Router
- Specifies the build command as `npm run build`
- Sets the output directory to `dist`

## Environment Variables (if needed)

If you add any environment variables for production, configure them in the Vercel dashboard:

1. Go to your project in the Vercel dashboard
2. Navigate to Settings → Environment Variables
3. Add your variables (they will be available during the build process)

## Automatic Deployments

When connected to Git:
- Each push to the `main` branch creates a new deployment
- Pull requests get preview deployments
- Previous deployments remain accessible via their URLs

## Custom Domain

To add a custom domain:
1. Go to your project in the Vercel dashboard
2. Navigate to Settings → Domains
3. Add your custom domain
4. Follow DNS configuration instructions

## Troubleshooting

### Build Failures
- Ensure all dependencies are listed in `package.json`
- Check that the build command is `npm run build`
- Verify that the output directory is `dist`

### Client-Side Routing
The `vercel.json` file includes a catch-all route to ensure React Router works correctly in production.

### Performance
The application is optimized for performance but may show chunk size warnings during build. This is normal for 3D applications with Three.js dependencies.

## Scaling

Vercel automatically scales your application based on traffic. For high-traffic applications, consider:

- Optimizing images and assets
- Implementing lazy loading for components
- Monitoring performance metrics in the Vercel dashboard

## Next Steps

After successful deployment:
1. Test all functionality on the live URL
2. Set up a custom domain (optional)
3. Monitor performance and usage in the Vercel dashboard
4. Set up analytics if needed