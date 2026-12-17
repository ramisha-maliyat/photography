from pathlib import Path
from html import escape
from urllib.parse import quote
import json
import hashlib
import re
import sys
import shutil
ROOT=Path(__file__).resolve().parent
C=json.loads((ROOT/'content.json').read_text(encoding='utf-8'))
# Only these two pages are affected by gallery edits. --all regenerates the full site.
TARGETS = {"index", "portfolio"} if "--all" not in sys.argv else {"index", "portfolio", "about", "prices", "contact"}
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".avif"}

def local_file(value):
 path=(ROOT/value).resolve()
 if not path.is_relative_to(ROOT) or not path.is_file():
  raise ValueError(f"Missing or invalid local image: {value}")
 return path.relative_to(ROOT).as_posix()

def folder_images(value):
 folder=(ROOT/value).resolve()
 if not folder.is_relative_to(ROOT):
  raise ValueError(f"Invalid image folder: {value}")
 if not folder.is_dir(): return []
 paths=[p for p in folder.rglob("*") if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS and not any(part.startswith(".") or part=="__MACOSX" for part in p.relative_to(folder).parts)]
 def natural_key(path):
  return [int(part) if part.isdigit() else part.casefold() for part in re.split(r"(\d+)",path.relative_to(folder).as_posix())]
 return [local_file(p.relative_to(ROOT).as_posix()) for p in sorted(paths,key=natural_key)]

def configured_weddings():
 # One immediate subfolder = one album. Scan ALL folders, not a fixed list.
 base=ROOT/'images/weddings'
 base.mkdir(parents=True,exist_ok=True)
 known={}
 for album in C.get('albums',[])+C.get('driveAlbums',[]):
  if album.get('folder'):
   known[Path(album['folder']).name]=album
 def folder_order(folder):
  names=list(known)
  return (0,names.index(folder.name)) if folder.name in known else (1,folder.name.casefold())
 result=[]
 for folder in sorted(base.iterdir(),key=folder_order):
  if not folder.is_dir() or folder.is_symlink() or folder.name.startswith('.') or folder.name=='__MACOSX': continue
  photos=folder_images(folder.relative_to(ROOT).as_posix())
  if not photos: continue
  meta=known.get(folder.name,{})
  # Explicit metadata wins. For new two-part couple slugs, display an ampersand.
  # Keep descriptive wedding collection titles and names already containing '&'.
  title=re.sub(r'[-_]+',' ',folder.name).strip()
  if title.islower(): title=title.title()
  parts=re.fullmatch(r'([^\s_&-]+)[-_]([^\s_&-]+)',folder.name)
  descriptive={'wedding','weddings','engagement','engagements','portrait','portraits','session','sessions','photography','photos','stories','collection','ceremony','ceremonies','reception','receptions','shoot','shoots','elopement','elopements'}
  if parts and not any(part.casefold() in descriptive for part in parts.groups()):
   title=' & '.join(part.title() if part.islower() else part for part in parts.groups())
  en=meta.get('en') or meta.get('name') or title
  da=meta.get('da') or meta.get('name') or en
  result.append({'id':folder.name,'en':en,'da':da,'photos':photos})
 return result

def award_image():
 frame=C["singleFrame"]
 if frame.get("awardFile"): return local_file(frame["awardFile"])
 files=folder_images(frame.get("awardFolder","images/awards"))
 # The supplied placeholder is not an actual award photo. Replacing it with a
 # real JPEG, or adding a different original, makes it an eligible photograph.
 files=[f for f in files if hashlib.sha256((ROOT/f).read_bytes()).hexdigest()!=frame.get("placeholderSha256")]
 if len(files)>1: raise ValueError("More than one award photograph found. Set singleFrame.awardFile explicitly in content.json.")
 return files[0] if files else ""

# Resolve and validate optional original wedding/award photos before writing any page.
WEDDINGS=configured_weddings()
AWARD=award_image()

def e(s):return escape(str(s),quote=True)
def asset_url(path):
 # Preserve the owner's filename case on case-sensitive hosts (Vercel).
 target=ROOT/path
 if not target.is_file():
  parent=target.parent
  if parent.is_dir():
   matches=[p for p in parent.iterdir() if p.is_file() and p.name.casefold()==target.name.casefold()]
   if len(matches)==1: path=matches[0].relative_to(ROOT).as_posix()
 return quote(path,safe="/")
def t(en,da,tag='span',cls=''):
 return f'<{tag}'+(f' class="{cls}"' if cls else '')+f' data-da="{e(da)}" data-en="{e(en)}">{e(en)}</{tag}>'
def link(h,en,da,cls='text-link'):
 return f'<a class="{cls}" href="{e(h)}">{t(en,da)}<span aria-hidden="true">↗</span></a>'
mark='<svg class="mark" viewBox="0 0 44 44" fill="none" aria-hidden="true"><path d="M5 36 22 6 39 36M12 25h20M22 6v30" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/><circle cx="22" cy="25" r="4" fill="var(--accent)"/></svg>'
brand=f'<a class="brand" href="index.html" aria-label="Framed By Mahdiuzzaman Aunim">{mark}<span class="brand-name">Framed By<small>Mahdiuzzaman Aunim</small></span></a>'
navs=[('index','Home','Forside'),('portfolio','Portfolio','Portefølje'),('prices','Sessions','Fotografering'),('about','About','Om'),('contact','Contact','Kontakt')]
def nav(page):
 return ''.join(f'<a href="{p}.html"'+(' aria-current="page"' if p==page else '')+f'>{t(en,da)}<span class="nav-dot" aria-hidden="true"></span></a>' for p,en,da in navs)
def header_tools(close=False):
 toggle = '<button class="icon-btn drawer-close" type="button" aria-label="Close navigation"><svg viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="m7 5 14 14M21 5 7 19"/></svg></button>' if close else '<button class="icon-btn menu-toggle" aria-label="Open navigation" aria-controls="drawer" aria-expanded="false" type="button"><svg viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 8h24M10 16h16"/></svg></button>'
 return f'<div class="tools"><div class="languages" aria-label="Language" role="group"><button data-lang="en" type="button">EN</button><span>/</span><button data-lang="da" type="button">DA</button></div><button class="icon-btn theme-toggle" aria-label="Switch theme" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path class="moon" d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/><g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></g></svg></button>{toggle}</div>'
def drawer_markup(page):
 links=''.join(f'<a class="drawer-link" href="{p}.html"'+(' aria-current="page"' if p==page else '')+f'>{t(en,da)}</a>' for p,en,da in navs)
 return f'<dialog id="drawer" class="drawer" aria-label="Navigation"><div class="shell header-inner drawer-top">{brand}{header_tools(True)}</div><div class="shell drawer-body"><nav class="drawer-nav" aria-label="Mobile navigation">{links}</nav></div></dialog>'
def header(page):
 return f'<a class="skip" href="#main">{t("Skip to content","Gå til indhold")}</a><header class="header"><div class="shell header-inner">{brand}<nav class="desktop-nav" aria-label="Main navigation">{nav(page)}</nav>{header_tools()}</div></header>{drawer_markup(page)}'
def footer():
 return f'<footer class="footer"><div class="shell footer-inner"><span>© <span data-year>2026</span> Framed By Mahdiuzzaman Aunim</span><div class="footer-links"><a href="contact.html">{t("Contact","Kontakt")}</a><a data-contact="instagram" hidden>Instagram ↗</a><a href="#top" class="back-top">{t("Back to top","Til toppen","span","back-top-label")}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></a></div><span class="signature" aria-label="R signature">R</span></div></footer>'
def page(key, title, desc, body, story=False):
 if not story and key not in TARGETS: return
 story_style = '<link rel="stylesheet" href="css/story-gallery.css?v=2">' if story or key in ('index','portfolio') else ''
 gallery_script = '' if story else '<script defer src="js/gallery.js?v=18"></script>'
 if key in ('index','portfolio') and not story:
  gallery_script += '<script defer src="js/story-viewer.js?v=1"></script>'
 (ROOT/f'{key}.html').write_text(f'''<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="{e(desc)}"><meta name="color-scheme" content="light dark"><meta name="aunim-version" content="18"><title>{e(title)} | Framed By Mahdiuzzaman Aunim</title><link rel="icon" href="images/favicon.svg" type="image/svg+xml"><script src="js/preferences.js"></script><link rel="stylesheet" href="css/site.css?v=18">{story_style}<script defer src="js/config.js"></script><script defer src="js/inquiry-pdf.js?v=18"></script><script defer src="js/site.js?v=18"></script>{gallery_script}</head><body id="top">{header("portfolio" if story else key)}<main id="main" tabindex="-1">{body}</main>{footer()}</body></html>''', encoding='utf-8')
def photo(src,en,da,cls='',num='01',zoom=False):
 # The default CSS background appears until the owner's image loads.
 return f'''<figure class="photo {cls}" {'data-zoom' if zoom else ''}><div class="photo-art" aria-hidden="true"><div class="art-orbit"></div><div class="art-window"></div><div class="art-line"></div><span class="art-index">A / {e(num)}</span></div><span class="photo-placeholder">{t('Photograph to be added','Fotografi på vej')}</span><img data-src="{e(asset_url(src))}" data-alt-da="{e(da)}" data-alt-en="{e(en)}" alt="{e(en)}" {'fetchpriority="high"' if cls=='hero-image' else 'loading="lazy"'} decoding="async"></figure>'''
def story(item,i):
 return f'<article class="work-card">{photo(item["file"],item["en"],item["da"],"work-image",f"{i:02}",True)}<div class="work-caption">{t(item["en"],item["da"],"h3")}<span class="micro">{i:02}</span></div></article>'
def intro(k, kd, title, td, desc, dd):
 return f'<section class="shell page-intro"><div>{t(k,kd,"p","eyebrow")}<h1>{t(title,td)}</h1></div>{t(desc,dd,"p","lead")}</section>'
def cta():
 return f'<section class="shell invitation"><div class="invitation-mark">{mark}</div><div>{t("Start with a conversation.","Begynd med en samtale.","h2")}{t("Tell me what you have in mind. We can work out the details together.","Fortæl mig, hvad I har i tankerne. Så finder vi detaljerne sammen.","p","lead")}</div>{link("contact.html","Plan a session","Planlæg fotografering","button")}</section>'
def hero_section():
 slides=C['hero']
 images=''.join(f'<img class="hero-slide{" is-active" if i==0 else ""}" src="{e(asset_url(x["file"]))}" alt="" aria-hidden="true" style="--focus:{e(x.get("position","50% 50%"))};--mobile-focus:{e(x.get("mobilePosition","50% 50%"))}" {"fetchpriority=high" if i==0 else "fetchpriority=low"} loading="eager" decoding="async">' for i,x in enumerate(slides))
 return f'''<section class="shell hero cinematic-hero" aria-label="Featured photographs"><div class="hero-visual" aria-hidden="true">{images}</div><div class="hero-copy">{t('Wedding & couple photography','Bryllups- og parfotografi','p','eyebrow')}<h1>{t('The day,','Dagen,')}<br>{t('as you lived it.','som I oplevede den.')}</h1><div class="hero-bottom">{t('The glances, the laughter and the little things that made the day yours.','Blikkene, latteren og de små ting, der gjorde dagen til jeres.','p','lead')}{link('#albums','Explore the stories','Se fortællingerne','button')}</div></div></section>'''

def story_key(album_id):
 # Stable, ASCII-only file names, even when the photo folder contains spaces,
 # ampersands or non-Latin characters. Hash prevents slug collisions.
 slug=re.sub(r'[^a-z0-9]+','-',album_id.lower()).strip('-')[:60] or 'album'
 digest=hashlib.sha256(album_id.encode('utf-8')).hexdigest()[:12]
 return f'story-{slug}-{digest}'

def album_markup(items,name_en,name_da,key):
 if not items:return ''
 cover=items[0]
 encoded=e(json.dumps(items,ensure_ascii=False,separators=(',',':')))
 # A normal page link remains the fallback when JavaScript is unavailable.
 return f'''<article class="album-card"><a class="story-album-link" href="{e(key)}.html" data-story-photos="{encoded}" data-story-en="{e(name_en)}" data-story-da="{e(name_da)}" aria-label="{e('Open album: '+name_en)}"><span class="photo album-cover"><img src="{e(cover['file'])}" data-alt-en="{e(cover['en'])}" data-alt-da="{e(cover['da'])}" alt="{e(cover['en'])}" loading="lazy" decoding="async"></span><span class="album-caption">{t(name_en,name_da,'span','album-title')}<svg class="album-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></span></a></article>'''

def album_items(album):
 catalog={x['file']:x for x in C['portfolio']}
 items=[catalog.get(x,{'file':x,'en':album['en'],'da':album['da']}) if isinstance(x,str) else x for x in album['photos']]
 return [{**item,'file':asset_url(item['file'])} for item in items]

def album_card(album,i):
 return album_markup(album_items(album),album['en'],album['da'],story_key(album['id']))

def write_story_page(album):
 items=album_items(album)
 key=story_key(album['id'])
 photos=[]
 for i,item in enumerate(items,1):
  url=e(item['file'])
  # Direct image URLs work without gallery JavaScript. The original photograph
  # is also accessible as an ordinary link; the browser back button returns here.
  loading='loading="eager" fetchpriority="high"' if i==1 else 'loading="lazy"'
  alt_en=f"{item['en']} — {i}"
  alt_da=f"{item['da']} — {i}"
  photos.append(f'''<figure class="story-gallery-photo"><a href="{url}"><img src="{url}" alt="{e(alt_en)}" data-alt-en="{e(alt_en)}" data-alt-da="{e(alt_da)}" {loading} decoding="async"></a></figure>''')
 body=intro('01 / The story','01 / Fortællingen',album['en'],album['da'],f"{len(items)} photograph{'s' if len(items)!=1 else ''}",f"{len(items)} fotografi{'er' if len(items)!=1 else ''}")
 body+=f'''<section class="shell story-gallery-section"><div class="story-gallery-toolbar"><a class="text-link" href="portfolio.html#albums"><span aria-hidden="true">←</span>{t('All stories','Alle fortællinger')}</a>{t('Select a photograph to view it full size.','Vælg et fotografi for at se det i fuld størrelse.','p','fineprint')}</div><div class="story-gallery-grid">{''.join(photos)}</div><div class="story-gallery-end"><a class="button outline" href="portfolio.html#albums">{t('Back to all stories','Tilbage til alle fortællinger')}<span aria-hidden="true">↗</span></a></div></section>'''
 page(key,album['en'],f"Wedding photographs — {album['en']}",body,story=True)
 return key

def album_section_markup(cards,home):
 more=link('portfolio.html','All stories','Alle fortællinger','text-link album-all-link') if home else ''
 return f'''<section id="albums" class="shell work-section album-section"><div class="section-head"><div>{t('01 / The collection','01 / Samlingen','p','eyebrow')}{t('Stories in frames.','Fortællinger i billeder.','h2')}</div></div><div class="album-lead">{t('A collection of moments, honestly told.','En samling af øjeblikke, ærligt fortalt.','p','album-intro')}{more}</div><div class="album-grid">{cards}</div></section>'''

def album_section(home):
 return album_section_markup(''.join(album_card(a,i) for i,a in enumerate(WEDDINGS,1)),home)

def single_frame():
 # Always render a dedicated recognition section, even before the owner supplies
 # the original. The clearly labeled placeholder can also be replaced in place.
 x=C['singleFrame']; file=AWARD or local_file(x['placeholderFile'])
 heading=('An award-winning frame.','Et prisvindende billede.')
 en=x.get('awardCaptionEn') or 'Award photograph'
 dan=x.get('awardCaptionDa') or 'Prisfotografi'
 detail=t(x['awardName'],x.get('awardNameDa') or x['awardName'],'p','award-detail') if AWARD and x.get('awardName') else ''
 pic=photo(file,en,dan,'single-image award-image','01',True).replace('data-zoom',f'data-zoom data-single data-title-en="{e(heading[0])}" data-title-da="{e(heading[1])}"',1)
 # The placeholder stays clearly labeled inside the image itself; replacing that
 # file requires no HTML change and doesn't leave an outdated placeholder caption.
 return f'''<section id="awards" class="single-frame-band award-band" aria-labelledby="award-heading"><div class="shell single-frame award-frame"><div class="single-copy"><div class="award-emblem" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="24" cy="19" r="12"/><path d="m17 29-5 14 12-6 12 6-5-14M24 12l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7Z"/></svg></div>{t('02 / Awards & recognition','02 / Priser og anerkendelse','p','eyebrow')}<h2 id="award-heading">{t(*heading)}</h2>{t('A single photograph, a special recognition.','Ét fotografi, en særlig anerkendelse.','p','lead')}{detail}</div>{pic}</div></section>'''

STORY_KEYS=[write_story_page(album) for album in WEDDINGS]

page('index','Wedding and couple photography','Framed By Mahdiuzzaman Aunim — weddings, couples and personal photographs.',hero_section()+album_section(True)+single_frame()+f'''<section class="shell statement"><div class="statement-index"><span class="dot"></span>{t('The intention','Intentionen')}</div><h2>{t('A photograph can hold','Et fotografi kan rumme')} <em>{t('what a day could not say.','det, dagen ikke kunne sige.')}</em></h2>{t('I look for the small exchanges, the in-between gestures and the atmosphere around them. The photographs are about the people first.','Jeg leder efter de små udvekslinger, bevægelserne indimellem og stemningen omkring dem. Billederne handler først og fremmest om menneskene.','p','lead')}</section><section class="about-band"><div class="shell about-split">{photo('images/aunim-portrait.jpg','Portrait of Aunim','Portræt af Aunim','portrait','A') }<div>{t('03 / Behind the photographs','03 / Bag billederne','p','eyebrow')}{t('An observer, before anything else.','En iagttager, før alt andet.','h2')}{t('I am Aunim. I make photographs with attention to people, their surroundings and the way they are together.','Jeg er Aunim. Jeg fotograferer med blik for mennesker, deres omgivelser og måden, de er sammen på.','p','lead')}{link('about.html','Meet Aunim','Mød Aunim')}</div></div></section>{cta()}''')
page('portfolio','Portfolio','Explore wedding photographs, albums and a standalone frame.',intro('01 / Portfolio','01 / Portefølje','The collection.','Samlingen.','A collection of fleeting moments, told in photographs.','En samling af flygtige øjeblikke, fortalt i fotografier.')+album_section(False)+single_frame()+cta())
page('about','About','Meet the photographer behind Framed By Mahdiuzzaman Aunim.',intro('02 / About','02 / Om','Looking, with care.','At se med omtanke.','Mahdiuzzaman Aunim / Photographer','Mahdiuzzaman Aunim / Fotograf')+f'<section class="shell about-split about-main">{photo("images/about-1.png","Portrait photograph","Portrætfotografi","portrait","01")}<div>{t("The person behind the lens","Personen bag kameraet","p","eyebrow")}{t("Space for the real things.","Plads til det ægte.","h2")}{t("My interest is in the way people inhabit a moment: a glance across a room, hands finding one another, the quiet just before a celebration begins. I want the photographs to feel connected to the people in them.","Jeg interesserer mig for den måde, mennesker er til stede i et øjeblik: et blik på tværs af rummet, hænder der finder hinanden, stilheden lige før en fest begynder. Jeg ønsker, at billederne føles forbundet med menneskene i dem.","p","lead")}</div></section><section class="shell about-split reverse">{photo("images/about-2.jpg","Photographic detail","Fotografisk detalje","portrait","02")}<div>{t("How I work","Sådan arbejder jeg","p","eyebrow")}{t("Direction when it helps. Room when it matters.","Vejledning når det hjælper. Plads når det betyder noget.","h2")}{t("We can plan the important parts together, leaving space for the day to take its own shape. My approach combines gentle guidance with observation.","Vi kan planlægge de vigtige dele sammen og give dagen plads til at finde sin egen form. Min tilgang kombinerer nænsom vejledning med observation.","p","lead")}</div></section>'+cta())
packages=C['packages']
pricecards=''.join(f'<article class="package"><span class="micro">0{i} / SESSION</span>{t(p["en"],p["da"],"h2")}<p class="price" data-usd="{p["usd"]}">USD {p["usd"]:,}</p>{t(p["desc"][0],p["desc"][1],"p","lead")}<ul>'+''.join(f'<li>{t(*f)}</li>' for f in p['features'])+f'</ul>{link("contact.html?package="+p["id"],"Discuss this session","Tal om fotograferingen","button outline")}</article>' for i,p in enumerate(packages,1))
page('prices','Sessions','Illustrative photography sessions and starting prices.',intro('03 / Sessions','03 / Fotografering','Make room for the day.','Giv dagen plads.','Three illustrative starting points for planning your photography.','Tre vejledende udgangspunkter for planlægning af fotografering.')+f'<section class="shell pricing"><div class="currency-row"><label for="currency">{t("Display currency","Vis valuta")}</label><select id="currency">'+''.join(f'<option>{x}</option>' for x in ['USD','DKK','EUR','GBP','BDT'])+f'</select></div><div class="package-grid">{pricecards}</div>{t("Demo prices and inclusions only. Currency conversions use illustrative fixed rates; confirm all terms before booking.","Kun eksempelpriser og ydelser. Valutaomregning bruger vejledende faste kurser; bekræft alle vilkår før booking.","p","fineprint")}</section><section class="shell faq"><h2>{t("A few practical details.","Et par praktiske detaljer.")}</h2>'+''.join(f'<details><summary>{t(q,qd)}</summary>{t(a,ad,"p","lead")}</details>' for q,qd,a,ad in [('Can we tailor a session?','Kan vi tilpasse fotograferingen?','Yes. The details can be discussed to suit your plans.','Ja. Detaljerne kan tilpasses jeres planer.'),('How is a booking confirmed?','Hvordan bekræftes en booking?','A booking is confirmed only after the terms have been agreed.','En booking bekræftes først, når vilkårene er aftalt.'),('What about travel?','Hvad med transport?','Include the venue or location in your inquiry so logistics can be discussed.','Angiv stedet i forespørgslen, så transport kan drøftes.')])+ '</section>'+cta())
def contact_channels():
 return f'''<div class="contact-channels"><p class="eyebrow">{t('Direct contact','Direkte kontakt')}</p><div class="channel-list"><a class="channel" data-contact="email" hidden><span class="channel-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></span><span><strong>Email</strong><small>{t('Bookings & detailed inquiries','Bookinger og forespørgsler')}</small><span class="channel-value" data-contact-value="email"></span></span><span aria-hidden="true">↗</span></a><a class="channel" data-contact="whatsapp" hidden><span class="channel-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 11.5a8 8 0 0 1-12 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z"/><path d="M9 8c-2 2 2 6 4 7l2-2-2-1-1 1-2-2 1-1-1-2Z"/></svg></span><span><strong>WhatsApp</strong><small>{t('Start a conversation','Start en samtale')}</small><span class="channel-value" data-contact-value="whatsapp"></span></span><span aria-hidden="true">↗</span></a><a class="channel" data-contact="instagram" hidden><span class="channel-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01" stroke-width="3" stroke-linecap="round"/></svg></span><span><strong>Instagram</strong><small>{t('Follow the work or send a DM','Følg arbejdet eller send en besked')}</small><span class="channel-value" data-contact-value="instagram"></span></span><span aria-hidden="true">↗</span></a></div><p class="channel-empty fineprint" data-contact-empty>{t('Contact details are not available yet. You can still prepare and save an inquiry below.','Kontaktoplysninger er endnu ikke tilgængelige. I kan stadig udfylde og gemme en forespørgsel.')}</p></div>'''
fields=[('name','Your names','Jeres navne','text',True),('email','Email address','E-mailadresse','email',True),('date','Preferred date','Ønsket dato','date',False),('location','Venue or location','Sted','text',False),('phone','Phone (optional)','Telefon (valgfrit)','tel',False),('guests','Approximate guests','Omtrentligt antal gæster','number',False)]
formfields=''.join(f'<div class="field"><label for="{n}">{t(en,da)}</label><input id="{n}" name="{n}" type="{typ}" '+('required ' if req else '')+('min="1" max="100000" ' if typ=='number' else '')+('maxlength="200" ' if typ in ('text','email','tel') else '')+'></div>' for n,en,da,typ,req in fields)
options=f'<option value="unsure">{e("Not sure yet")}</option>'+''.join(f'<option value="{p["id"]}" data-en="{e(p["en"])}" data-da="{e(p["da"])}">{e(p["en"])}</option>' for p in packages)
page('contact','Contact','Contact Framed By Mahdiuzzaman Aunim and plan your session.',intro('04 / Contact','04 / Kontakt',"Let’s talk about your day.",'Lad os tale om jeres dag.','A date, a place or just an idea. Start wherever you are.','En dato, et sted eller blot en idé. Begynd, hvor I er.')+f'<section class="shell contact-grid"><aside>{photo("images/contact.png","Photographic detail","Fotografisk detalje","contact-image","04")}{t("A little information goes a long way.","Lidt information rækker langt.","h2")}{t("For availability, bookings or a creative collaboration, get in touch directly or prepare a detailed inquiry.","Kontakt mig direkte om ledige datoer, bookinger eller kreative samarbejder, eller udfyld en detaljeret forespørgsel.","p","lead")}{contact_channels()}</aside><form id="booking" class="form"><div class="full form-heading">{t("Booking inquiry","Bookingforespørgsel","p","eyebrow")}{t("Tell me about your plans.","Fortæl mig om jeres planer.","h2")}{t("Required: name and email. Other details are optional.","Påkrævet: navn og e-mail. Øvrige oplysninger er valgfrie.","p","fineprint")}</div>{formfields}<div class="field full"><label for="package">{t("Session","Fotografering")}</label><select id="package" name="package">{options}</select></div><div class="field full"><label for="message">{t("A little about your plans","Lidt om jeres planer")}</label><textarea id="message" name="message" rows="5" maxlength="4000"></textarea></div><div class="full">{t("Review your details before choosing how to share them. A booking is only confirmed after we agree on the details.","Gennemse jeres oplysninger, før I vælger at dele dem. En booking bekræftes først, når vi har aftalt detaljerne.","p","fineprint")}<button class="button" type="submit">{t("Review my inquiry","Gennemse forespørgsel")} ↗</button></div></form></section><dialog id="inquiry" class="modal inquiry-modal" aria-labelledby="inquiry-heading"><div class="modal-head"><div>{t("A little closer","Lidt tættere på","p","eyebrow")}{t("Review your inquiry","Gennemse jeres forespørgsel","h2")}</div><button class="icon-btn modal-close" aria-label="Close" type="button">×</button></div><div class="inquiry-sheet"><div class="sheet-head"><div class="sheet-brand">{mark}<span>Framed By<small>Mahdiuzzaman Aunim</small></span></div>{t("DRAFT / NOT SENT","KLADDE / IKKE SENDT","span","draft-chip")}</div><div class="sheet-title"><p class="micro">{t("Photography inquiry","Fotoforespørgsel")}</p><h2 id="inquiry-heading">{t("A day in the making.","En dag tager form.")}</h2>{t("A little outline of what you have in mind.","Et lille overblik over jeres planer.","p","lead")}</div><div id="summary" class="summary-grid"></div><div class="sheet-foot">{t("Prepared by you · Not a confirmed booking","Udfyldt af jer · Ingen bekræftet booking")}<span class="signature">R</span></div></div><div class="inquiry-note">{t("Nothing has been sent yet. Choose a contact method below, or keep a copy for yourself.","Intet er sendt endnu. Vælg en kontaktmetode nedenfor, eller gem en kopi.")}</div><section class="delivery-panel" aria-label="Inquiry delivery"><p class="eyebrow">{t("Send your inquiry","Send jeres forespørgsel")}</p><div class="delivery-actions"><button id="send-inquiry" class="button" type="button" hidden>{t("Send inquiry","Send forespørgsel")} ↗</button><a id="email-inquiry" class="button" hidden>{t("Continue by email","Fortsæt via e-mail")} ↗</a><a id="whatsapp-inquiry" class="button outline" target="_blank" rel="noopener noreferrer" hidden>{t("Continue on WhatsApp","Fortsæt på WhatsApp")} ↗</a><a id="instagram-inquiry" class="button outline" target="_blank" rel="noopener noreferrer" hidden>{t("Open Instagram","Åbn Instagram")} ↗</a></div><p id="delivery-help" class="fineprint"></p><p id="delivery-status" role="status" class="delivery-status"></p></section><div class="modal-actions"><button id="edit-inquiry" class="button outline" type="button">{t("Edit details","Rediger oplysninger")}</button><button id="copy-inquiry" class="button outline" type="button">{t("Copy details","Kopiér oplysninger")}</button><button id="download" class="button outline" type="button"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg>{t("Save PDF","Gem PDF")}</button></div><p id="download-status" role="status" class="download-status"></p><textarea id="copy-fallback" class="copy-fallback" readonly hidden aria-label="Inquiry text"></textarea></dialog>')
(ROOT/'images/favicon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44"><rect width="44" height="44" rx="8" fill="#282620"/><path d="M5 36 22 6 39 36M12 25h20M22 6v30" fill="none" stroke="#f8f6f0" stroke-width="1.5"/><circle cx="22" cy="25" r="4" fill="#c8baa2"/></svg>', encoding='utf-8')


if "--publish" in sys.argv:
 out=ROOT/'dist'
 if out.exists(): shutil.rmtree(out)
 out.mkdir()
 for name in ('index','portfolio','about','prices','contact',*STORY_KEYS):
  shutil.copy2(ROOT/f'{name}.html',out/f'{name}.html')
 for name in ('css','js','images'):
  shutil.copytree(ROOT/name,out/name,ignore=shutil.ignore_patterns('.*','__MACOSX','Thumbs.db','Desktop.ini'))
 print(f'Published {len(WEDDINGS)} albums to {out}')
else:
 print(f'Updated {len(WEDDINGS)} albums ({sum(len(a["photos"]) for a in WEDDINGS)} photographs).')
