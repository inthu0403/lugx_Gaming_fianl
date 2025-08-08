#!/bin/bash
echo "💉 Injecting analytics script into HTML files..."

ANALYTICS_SCRIPT='<script src="/js/analytics-script.js"></script>'

# Find all HTML files in the website directory
find frontend/website -name "*.html" -type f | while read file; do
    echo "Processing: $file"
    
    # Check if script is already injected
    if grep -q "analytics-script.js" "$file"; then
        echo "  ⚠️  Analytics already injected, skipping..."
        continue
    fi
    
    # Inject script before closing head tag
    sed -i "s|</head>|  $ANALYTICS_SCRIPT\n</head>|g" "$file"
    echo "  ✅ Analytics script injected"
done

echo "🎯 Analytics injection completed!"
