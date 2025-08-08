// frontend/analytics-script.js
(function() {
    // Configuration
    const ANALYTICS_URL = 'http://analytics-service:3003/analytics';
    const SESSION_ID = generateSessionId();
    let scrollDepthTracked = [];
    let pageLoadTime = Date.now();

    // Generate unique session ID
    function generateSessionId() {
        return 'session_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    }

    // Send analytics data
    async function sendAnalytics(endpoint, data) {
        try {
            const payload = {
                ...data,
                session_id: SESSION_ID,
                user_agent: navigator.userAgent,
                page_url: window.location.href,
                timestamp: new Date().toISOString()
            };

            await fetch(`${ANALYTICS_URL}/${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });
        } catch (error) {
            console.debug('Analytics tracking error:', error);
        }
    }

    // Track page view
    function trackPageView() {
        sendAnalytics('pageview', {
            referrer: document.referrer
        });
    }

    // Track clicks
    function trackClicks() {
        document.addEventListener('click', function(event) {
            const element = event.target;
            const elementText = element.textContent?.trim().substring(0, 100) || '';
            const elementTag = element.tagName.toLowerCase();
            const elementId = element.id || '';
            const elementClass = element.className || '';

            sendAnalytics('click', {
                element: `${elementTag}${elementId ? '#' + elementId : ''}${elementClass ? '.' + elementClass.split(' ')[0] : ''}`,
                element_text: elementText
            });
        });
    }

    // Track scroll depth
    function trackScrollDepth() {
        window.addEventListener('scroll', function() {
            const scrollPercent = Math.round((window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100);
            
            // Track at 25%, 50%, 75%, and 100%
            const milestones = [25, 50, 75, 100];
            
            for (let milestone of milestones) {
                if (scrollPercent >= milestone && !scrollDepthTracked.includes(milestone)) {
                    scrollDepthTracked.push(milestone);
                    sendAnalytics('scroll', {
                        scroll_depth: milestone
                    });
                }
            }
        });
    }

    // Track session duration on page unload
    function trackSessionDuration() {
        window.addEventListener('beforeunload', function() {
            const sessionDuration = Date.now() - pageLoadTime;
            
            // Use sendBeacon for reliable tracking during page unload
            const data = JSON.stringify({
                session_id: SESSION_ID,
                user_agent: navigator.userAgent,
                page_url: window.location.href,
                data: JSON.stringify({ session_duration: sessionDuration })
            });

            navigator.sendBeacon(`${ANALYTICS_URL}/session`, data);
        });
    }

    // Initialize tracking when DOM is ready
    function initTracking() {
        // Track page view immediately
        trackPageView();
        
        // Set up event listeners
        trackClicks();
        trackScrollDepth();
        trackSessionDuration();
        
        console.debug('Lugx Gaming Analytics initialized with session:', SESSION_ID);
    }

    // Initialize when DOM is loaded
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initTracking);
    } else {
        initTracking();
    }

    // Expose analytics function globally for manual tracking
    window.lugxAnalytics = {
        track: sendAnalytics,
        sessionId: SESSION_ID
    };
})();
