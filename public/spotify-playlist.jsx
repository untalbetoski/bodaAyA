// spotify-playlist.jsx — cloud persistence guard + site patch loaders + Spotify collaborative playlist
(function enforceCloudPersistence(){
  if (!window.MockServer || window.MockServer.__cloudPersistenceGuarded) return;
  const originalGetContent = window.MockServer.getContent.bind(window.MockServer);
  const originalSaveContent = window.MockServer.saveContent.bind(window.MockServer);
  const isLocal = ['localhost','127.0.0.1'].includes(window.location.hostname);

  window.MockServer.getContent = async function(){
    try {
      const res = await fetch('/api/content?ts=' + Date.now(), { cache:'no-store' });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok && json.data) {
        try { window.__AA_SITE_DATA = json.data; } catch(e) {}
        return { ok:true, data:json.data, source:json.source || 'cloud' };
      }
      if (res.ok && json.ok && !json.data) return { ok:true, data:DEFAULT_DATA, source:json.source || 'cloud-empty' };
      throw new Error(json.error || 'Cloud content could not be loaded');
    } catch(e) {
      console.error('[CloudPersistence] load failed:', e);
      if (isLocal) return originalGetContent();
      return { ok:false, data:DEFAULT_DATA, error:e.message || 'cloud_load_failed' };
    }
  };

  window.MockServer.saveContent = async function(data){
    try {
      const res = await fetch('/api/content', {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body:JSON.stringify({ data }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok && json.remoteSaved) {
        const saved = json.data || data;
        try {
          window.__AA_SITE_DATA = saved;
          window.dispatchEvent(new CustomEvent('aa:content-updated', { detail:{ data:saved } }));
        } catch(e) {}
        return { ok:true, savedAt:json.savedAt, remoteSaved:true, source:json.source || 'cloud', data:saved };
      }
      throw new Error(json.error || 'Cloud save was not confirmed');
    } catch(e) {
      console.error('[CloudPersistence] save failed:', e);
      if (isLocal) return originalSaveContent(data);
      return { ok:false, remoteSaved:false, error:e.message || 'cloud_save_failed' };
    }
  };

  window.MockServer.__cloudPersistenceGuarded = true;
})();

(function loadCssOnce(href){
  try {
    if (document.querySelector('link[href="' + href + '"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  } catch(e) {}
})('minimal-editorial-theme.css');

function aaLoadScriptSync(src, opts){
  opts = opts || {};
  try {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', src, false);
    xhr.send(null);
    if (xhr.status >= 200 && xhr.status < 300) {
      const code = opts.react && window.Babel
        ? Babel.transform(xhr.responseText, { presets:['react'] }).code
        : xhr.responseText;
      (0, eval)(code);
    }
  } catch (e) {
    console.error('[' + (opts.name || src) + '] loader failed:', e);
  }
}

aaLoadScriptSync('cloud-bootstrap.jsx?v=1', { name:'CloudBootstrap' });
aaLoadScriptSync('google-maps.jsx?v=1', { name:'GoogleMaps', react:true });
aaLoadScriptSync('event-map-autogenerator.js?v=1', { name:'EventMapAutogenerator' });
aaLoadScriptSync('nahon-patch.js?v=1', { name:'Nahón' });
aaLoadScriptSync('monogram-site.js?v=1', { name:'Monogram' });
aaLoadScriptSync('pinterest-dresscode.js?v=1', { name:'Pinterest' });
aaLoadScriptSync('dress-colors-label.js?v=6', { name:'DressColorsLabel' });
aaLoadScriptSync('dress-code-gallery.js?v=4', { name:'DressCodeGallery' });
aaLoadScriptSync('minimal-theme.js?v=1', { name:'MinimalTheme' });
aaLoadScriptSync('script-font-force.js?v=1', { name:'ScriptFontForce' });
aaLoadScriptSync('welcome-after-countdown.js?v=1', { name:'WelcomeAfterCountdown' });
aaLoadScriptSync('friday-program-close.js?v=1', { name:'FridayProgramClose' });
aaLoadScriptSync('event-place-images.js?v=5', { name:'StableEventMedia' });
aaLoadScriptSync('admin-panel-repair.js?v=11', { name:'AdminPanelRepair' });

(function loadCitrusInspirationTheme(){
  try {
    if (document.querySelector('link[href="citrus-inspiration-theme.css"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'citrus-inspiration-theme.css?v=1';
    document.head.appendChild(link);
  } catch (e) {
    console.error('[CitrusTheme] loader failed:', e);
  }
})();

const SPOTIFY_PLAYLIST_URL = "https://open.spotify.com/playlist/2yuFG9u83IBvIlOmMyiBj7?si=MKOfzZ80TQW-UYQXgcbEkA&utm_source=native-share-menu&pt=55c8bf23371883041414531089076687&pi=6S8PePdITTyw-";
const SPOTIFY_EMBED_URL = "https://open.spotify.com/embed/playlist/2yuFG9u83IBvIlOmMyiBj7?utm_source=generator&theme=0";

function aaSpotifyPlaylistLinks(value) {
  try {
    const u = new URL(String(value || "").trim());
    if (u.protocol !== "https:" || u.hostname !== "open.spotify.com" || u.username || u.password || u.port) return null;
    const m = u.pathname.match(/^\/(?:intl-[a-zA-Z-]+\/)?(?:embed\/)?playlist\/([A-Za-z0-9]{22})\/?$/);
    if (!m) return null;
    return { url: "https://open.spotify.com/playlist/" + m[1] + u.search, embed: "https://open.spotify.com/embed/playlist/" + m[1] + "?utm_source=generator&theme=0" };
  } catch(e) { return null; }
}
window.aaSpotifyPlaylistLinks = aaSpotifyPlaylistLinks;
window.aaSpotifyDefaultUrl = SPOTIFY_PLAYLIST_URL;

function SpotifyPlaylistSection({ data, L, lang }) {
  const saved = aaSpotifyPlaylistLinks(data?.spotify_playlist_url);
  const links = saved && !["ab3cf25b4dfbfd4c75055e8ceaa97445", "7abe3acd44e9e78054f24448ac792212"].includes(new URL(saved.url).searchParams.get("pt"))
    ? saved : aaSpotifyPlaylistLinks(SPOTIFY_PLAYLIST_URL);
  const title = lang === "es" ? "Ayúdanos a armar la playlist" : "Help us build the playlist";
  const note = lang === "es" ? "¿Qué canción te haría salir a la pista? Mándanos tu favorita aquí, sin necesidad de tener Spotify." : "What song would get you on the dance floor? Send us your favorite here, no Spotify account needed.";
  const es = lang === "es";
  const button = es ? "Unirme en Spotify" : "Join on Spotify";
  const hint = es ? "Abre la invitación en la app de Spotify y acepta unirte. Si se abre el navegador, copia el enlace y pégalo en Buscar dentro de la app." : "Open the invitation in the Spotify app and accept it. If your browser opens, copy the link and paste it into Search in the app.";
  const [status, setStatus] = React.useState("");
  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(links.url);
      setStatus("copied");
    } catch (error) {
      setStatus("manual");
    }
  }

  return (
    <section className="s" id="playlist">
      <WatercolorStamp size={360} style={{ position:"absolute", top:"8%", left:"-8%", opacity:.35, transform:"rotate(-20deg)" }} />
      <div className="inner" style={{ maxWidth:820 }}>
        <SectionHead kicker={L.playlist_kicker} title={title} sub={note} />
        <SongRequestForm es={es} />
        <Reveal>
          <div style={{
            border:"1px solid var(--line)",
            background:"rgba(255,255,255,.55)",
            padding:"34px 28px",
            boxShadow:"var(--shadow)",
            display:"grid",
            gap:24,
          }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:20, flexWrap:"wrap" }}>
              <div>
                <div className="micro" style={{ color:"var(--sage-deep)", marginBottom:8 }}>Spotify</div>
                <div style={{ fontSize:18, color:"var(--ink-soft)", fontStyle:"italic", lineHeight:1.55 }}>{hint}</div>
              </div>
              <a className="btn btn-filled" href={links.url} rel="noopener noreferrer" style={{ textDecoration:"none" }}>
                {button}
              </a>
            </div>
            <div>
              <button type="button" className="btn" onClick={copyInvite}>{es ? "Copiar invitación" : "Copy invitation"}</button>
              <div role="status" style={{marginTop:8}}>
                {status === "copied" && (es ? "Enlace copiado. Pégalo en Buscar en Spotify." : "Link copied. Paste it into Spotify Search.")}
                {status === "manual" && <input aria-label={es ? "Enlace de invitación" : "Invitation link"} readOnly value={links.url} onFocus={e => e.target.select()} style={{width:"100%",fontSize:16}} />}
              </div>
            </div>
            <iframe
              title="Spotify playlist Andrea y Alberto"
              src={links.embed}
              width="100%"
              height="380"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              style={{ borderRadius:12, border:"1px solid var(--line)", background:"var(--paper-2)" }}
            ></iframe>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

try { PlaylistSection = SpotifyPlaylistSection; } catch(e) {}
window.PlaylistSection = SpotifyPlaylistSection;

function SongRequestForm({es}) {
  const [title,T]=React.useState(''),[artist,A]=React.useState(''),[state,S]=React.useState('');
  const busy=state==='busy';
  async function send(e){
    e.preventDefault();
    if(busy)return;
    if(!title.trim()||!artist.trim())return S('invalid');
    S('busy');
    try{
      const res=await fetch('/api/song',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,artist})});
      if(res.status===400)return S('invalid');
      const x=await res.json();
      if(!res.ok||!x.ok)throw Error();
      S(x.duplicate?'duplicate':'sent');T('');A('');
    }catch{S('error')}
  }
  const input={display:'block',width:'100%',boxSizing:'border-box',border:'1px solid var(--line)',borderRadius:8,padding:14,fontSize:16,background:'var(--paper)',color:'var(--ink)',marginTop:6};
  const feedback={
    sent:es?'¡Gracias! Recibimos tu canción. Puedes sugerir otra.':'Thank you! We received your song. Feel free to send another.',
    duplicate:es?'¡Ya nos habían pedido esa canción! Puedes sugerir otra.':'That song is already on our list! Try another.',
    invalid:es?'Escribe el título y el artista sin enlaces.':'Enter a song and artist without links.',
    error:es?'No pudimos confirmar el envío. Inténtalo de nuevo.':'We could not confirm your request. Please try again.'
  };
  return <form onSubmit={send} style={{display:'grid',gap:18,margin:'0 auto 32px',padding:'clamp(18px,4vw,36px)',background:'rgba(255,255,255,.7)',border:'1px solid var(--line)',boxShadow:'var(--shadow)',position:'relative'}}>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,220px),1fr))',gap:16,textAlign:'left'}}>
      <label>{es?'Canción':'Song title'}<input style={input} required disabled={busy} maxLength={120} value={title} placeholder={es?'Título de la canción':'Song title'} onChange={e=>{T(e.target.value);S('')}} /></label>
      <label>{es?'Artista o grupo':'Artist or band'}<input style={input} required disabled={busy} maxLength={100} value={artist} placeholder={es?'¿Quién la canta?':'Who sings it?'} onChange={e=>{A(e.target.value);S('')}} /></label>
    </div>
    <button type="submit" className="btn btn-filled" disabled={busy} style={{justifySelf:'center'}}>{busy?(es?'Enviando…':'Sending…'):(es?'Enviar sugerencia':'Send song request')}</button>
    <div role="status" style={{textAlign:'center',fontSize:17}}>{feedback[state] || (es?'Andrea y Alberto revisarán las sugerencias para la fiesta.':'Andrea and Alberto will review requests for the party.')}</div>
  </form>;
}
