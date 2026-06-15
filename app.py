import os
import re
import time
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_DURATION = 600  # 10 minutes cache
cached_feed_data = None
cache_timestamp = 0

def fetch_and_parse_feed(force_refresh=False):
    global cached_feed_data, cache_timestamp
    current_time = time.time()
    
    # Use cache if available, valid, and not forced to refresh
    if not force_refresh and cached_feed_data and (current_time - cache_timestamp < CACHE_DURATION):
        return cached_feed_data, "cache"
        
    try:
        # User-agent header to avoid potential rate limit blocks
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        req = urllib.request.Request(FEED_URL, headers=headers)
        with urllib.request.urlopen(req, timeout=15) as response:
            xml_data = response.read()
            
        root = ET.fromstring(xml_data)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        for entry in root.findall('atom:entry', ns):
            title = entry.find('atom:title', ns).text  # e.g., "June 15, 2026"
            updated = entry.find('atom:updated', ns).text  # Timestamp
            entry_id = entry.find('atom:id', ns).text
            
            # Extract links if any
            link_el = entry.find('atom:link', ns)
            link_url = ""
            if link_el is not None:
                link_url = link_el.attrib.get('href', '')
                
            content_el = entry.find('atom:content', ns)
            content_html = content_el.text if content_el is not None else ""
            
            # Extract individual updates under the same entry
            updates = []
            matches = re.finditer(r'<h3>(.*?)</h3>(.*?)(?=<h3>|$)', content_html, re.DOTALL)
            
            has_matches = False
            for idx, match in enumerate(matches):
                has_matches = True
                update_type = match.group(1).strip()
                update_html = match.group(2).strip()
                
                # Clean up HTML to get a clean text representation (useful for tweets)
                plain_text = re.sub(r'<[^>]+>', '', update_html)
                # Collapse whitespaces and clean up
                plain_text = re.sub(r'\s+', ' ', plain_text).strip()
                
                updates.append({
                    'id': f"{entry_id}_upd_{idx}",
                    'type': update_type,
                    'html': update_html,
                    'text': plain_text
                })
                
            # Fallback if no <h3> headers are found in the entry content
            if not has_matches and content_html.strip():
                plain_text = re.sub(r'<[^>]+>', '', content_html)
                plain_text = re.sub(r'\s+', ' ', plain_text).strip()
                updates.append({
                    'id': f"{entry_id}_upd_0",
                    'type': 'Update',
                    'html': content_html,
                    'text': plain_text
                })
                
            entries.append({
                'date': title,
                'updated': updated,
                'id': entry_id,
                'link': link_url,
                'updates': updates
            })
            
        cached_feed_data = entries
        cache_timestamp = current_time
        return entries, "network"
        
    except Exception as e:
        print(f"Error fetching/parsing feed: {e}")
        # If network call fails and we have cached data, return the cache as fallback (even if expired)
        if cached_feed_data:
            return cached_feed_data, "fallback"
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def get_notes():
    force = request.args.get('force', 'false').lower() == 'true'
    try:
        notes, source = fetch_and_parse_feed(force_refresh=force)
        return jsonify({
            'success': True,
            'source': source,
            'timestamp': cache_timestamp,
            'data': notes
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    # Running on port 5000 by default
    app.run(debug=True, port=5000)
