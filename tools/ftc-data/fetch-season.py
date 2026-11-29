#!/usr/bin/env python3
"""Download the real FTC season calendar and who is registered at each event, for season and event mode.

Source: FTCScout's public REST API (https://api.ftcscout.org, no key needed), which mirrors FIRST's FTC event data.
Keeps every event that counts for advancement: qualifiers, league tournaments, super-qualifiers, regional/provincial/state
championships and the FIRST Championship, for every region in the world, plus every team registered at any of them.

Writes js/data/ftc-season.js:
  BBFTC = { season, fetched, regions: [[code, label]], ev: [[code, name, type, region, start, city, [team numbers]]],
            t: { number: [name, city, state, country, rookie year] } }
  type: Q qualifier, L league tournament, S super-qualifier, C regional championship, W FIRST Championship

Run from the repository root:  python3 tools/ftc-data/fetch-season.py [season]   (season = the year it starts, e.g. 2026)
"""
import json, sys, time, urllib.request, concurrent.futures, datetime, re

SEASON = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
API = 'https://api.ftcscout.org/rest/v1'
TYPES = {'Qualifier': 'Q', 'LeagueTournament': 'L', 'SuperQualifier': 'S', 'Championship': 'C', 'FIRSTChampionship': 'W'}


def get(path, tries=4):
    for k in range(tries):
        try:
            req = urllib.request.Request(API + path, headers={'User-Agent': 'bubblotics-sim-season-data/1.0', 'Accept': 'application/json'})
            return json.load(urllib.request.urlopen(req, timeout=60))
        except Exception as e:  # network hiccup or rate limit: back off and retry
            if k == tries - 1:
                raise
            time.sleep(2 ** k)


def label(region, evs):
    """A readable region name: from its championship's name if it has one, else from where its events are."""
    for e in evs:
        if e['type'] == 'Championship':
            n = re.sub(r'\b(FIRST Tech Challenge|FTC|Regional|State|Provincial|National|Championship|Event|Tournament|Division)\b', '', e['name'])
            n = re.sub(r'\s+', ' ', n).strip(' -,:')
            if n:
                return n
    e = evs[0]
    if len(region) == 2:  # a whole country is one region (e.g. TR, KZ, RO): just the country's name
        return e.get('country') or region
    return ', '.join(x for x in (e.get('state'), e.get('country')) if x) or region


def main():
    events = [e for e in get('/events/search/%d' % SEASON) if e['type'] in TYPES and not e.get('remote')]
    events.sort(key=lambda e: (e['start'], e['name']))
    print('events kept:', len(events))
    with concurrent.futures.ThreadPoolExecutor(8) as ex:
        regs = list(ex.map(lambda e: [t['teamNumber'] for t in get('/events/%d/%s/teams' % (SEASON, e['code']))], events))
    used = sorted({n for r in regs for n in r})
    print('teams registered somewhere:', len(used), '| registrations:', sum(map(len, regs)))
    allteams = {t['number']: t for t in get('/teams/search?limit=100000')}
    byreg = {}
    for e in events:
        byreg.setdefault(e['regionCode'], []).append(e)
    regions = sorted(([r, label(r, evs)] for r, evs in byreg.items() if r), key=lambda x: x[1])
    out = {
        'season': SEASON,
        'fetched': datetime.date.today().isoformat(),
        'regions': regions,
        'ev': [[e['code'], e['name'], TYPES[e['type']], e['regionCode'] or '', e['start'], e.get('city') or '', r] for e, r in zip(events, regs)],
        't': {str(n): [allteams[n]['name'], allteams[n].get('city') or '', allteams[n].get('state') or '', allteams[n].get('country') or '', allteams[n].get('rookieYear') or SEASON]
              for n in used if n in allteams},
    }
    js = ('/* The real FTC %d-%d season (every qualifier, league tournament, regional championship and the FIRST Championship, worldwide) and the teams registered at each,\n'
          '   from FTCScout (api.ftcscout.org), fetched %s by tools/ftc-data/fetch-season.py. Re-run that script to refresh. */\n'
          'window.BBFTC=%s;\n') % (SEASON, SEASON + 1, out['fetched'], json.dumps(out, separators=(',', ':'), ensure_ascii=False))
    open('js/data/ftc-season.js', 'w', encoding='utf-8').write(js)
    print('regions:', len(regions), '| file size: %.0f KB' % (len(js.encode()) / 1024))


main()
