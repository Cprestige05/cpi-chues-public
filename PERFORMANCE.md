
# Performance Optimization Guide

## 1. Image Optimization
- **Lazy Loading**: Use the `OptimizedImage` component which defaults to `loading="lazy"`.
- **Format**: Serve images in WebP format where possible.
- **Responsive Sizes**: Ensure images have `width` and `height` attributes to prevent layout shifts.

## 2. Code Splitting Strategy
The Vite configuration is set up to split code into logical chunks:
- `vendor`: React, React DOM, React Router
- `ui`: Radix UI components, Lucide icons
- `utils`: Utility libraries like date-fns, clsx

## 3. CSS Optimization
- CSS code splitting is enabled in Vite (`cssCodeSplit: true`).
- Tailwind CSS purges unused styles automatically during the build process.

## 4. JavaScript Optimization
- Terser is configured to minify the output and remove `console.log` and `debugger` statements in production.
- Dynamic imports are used for route-level code splitting where applicable.

## 5. Caching Strategy
- Configure your web server (Nginx/Apache) to serve static assets with long cache expiration headers (`Cache-Control: public, max-age=31536000`).

## 6. Monitoring Tools
- Use **Lighthouse** in Chrome DevTools to audit performance.
- Use **WebPageTest** for detailed waterfall charts.

## 7. Performance Budgets
Aim for the following Core Web Vitals metrics:
- **FCP (First Contentful Paint)**: < 2.0s
- **LCP (Largest Contentful Paint)**: < 2.5s
- **CLS (Cumulative Layout Shift)**: < 0.1

### Running Audits
To run a Lighthouse audit locally:
1. Build the project: `npm run build`
2. Serve the build: `npm run start`
3. Open Chrome DevTools -> Lighthouse -> Generate report.
