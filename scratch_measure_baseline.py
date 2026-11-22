import os
import subprocess
import json
import statistics

CHROME_PATH = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
os.environ["CHROME_PATH"] = CHROME_PATH

def run_lh(url, preset, output_path):
    cmd = [
        "npx", "lighthouse", url,
        "--only-categories=performance,accessibility,best-practices,seo",
        "--output=json",
        f"--output-path={output_path}",
        "--quiet",
        '--chrome-flags="--headless=new"'
    ]
    if preset == "desktop":
        cmd.append("--preset=desktop")
    
    print(f"Running: {' '.join(cmd)}")
    res = subprocess.run(" ".join(cmd), shell=True, env=os.environ, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"Error running lighthouse: {res.stderr}")
    return output_path

def extract_metrics(json_path):
    with open(json_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    cats = data.get('categories', {})
    audits = data.get('audits', {})
    return {
        'performance': round((cats.get('performance', {}).get('score') or 0) * 100),
        'accessibility': round((cats.get('accessibility', {}).get('score') or 0) * 100),
        'best-practices': round((cats.get('best-practices', {}).get('score') or 0) * 100),
        'seo': round((cats.get('seo', {}).get('score') or 0) * 100),
        'fcp': audits.get('first-contentful-paint', {}).get('numericValue', 0),
        'lcp': audits.get('largest-contentful-paint', {}).get('numericValue', 0),
        'tbt': audits.get('total-blocking-time', {}).get('numericValue', 0),
        'cls': audits.get('cumulative-layout-shift', {}).get('numericValue', 0),
        'speed_index': audits.get('speed-index', {}).get('numericValue', 0),
    }

def main():
    runs = {
        'mobile': [],
        'desktop': []
    }
    
    for i in range(1, 4):
        p = f"baseline_mobile_{i}.json"
        run_lh("http://localhost:4173/en", "mobile", p)
        m = extract_metrics(p)
        print(f"Mobile Run {i}: {m}")
        runs['mobile'].append(m)

    for i in range(1, 4):
        p = f"baseline_desktop_{i}.json"
        run_lh("http://localhost:4173/en", "desktop", p)
        m = extract_metrics(p)
        print(f"Desktop Run {i}: {m}")
        runs['desktop'].append(m)

    medians = {}
    for mode in ['mobile', 'desktop']:
        medians[mode] = {
            'performance': statistics.median([r['performance'] for r in runs[mode]]),
            'accessibility': statistics.median([r['accessibility'] for r in runs[mode]]),
            'best-practices': statistics.median([r['best-practices'] for r in runs[mode]]),
            'seo': statistics.median([r['seo'] for r in runs[mode]]),
            'fcp': statistics.median([r['fcp'] for r in runs[mode]]),
            'lcp': statistics.median([r['lcp'] for r in runs[mode]]),
            'tbt': statistics.median([r['tbt'] for r in runs[mode]]),
            'cls': statistics.median([r['cls'] for r in runs[mode]]),
            'speed_index': statistics.median([r['speed_index'] for r in runs[mode]]),
        }
    
    print("\n=== MEDIANS ===")
    print(json.dumps(medians, indent=2))
    with open('baseline_medians.json', 'w') as f:
        json.dump({'runs': runs, 'medians': medians}, f, indent=2)

if __name__ == '__main__':
    main()
