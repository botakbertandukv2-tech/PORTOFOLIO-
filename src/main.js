import * as THREE from 'three';
import { createClient } from '@supabase/supabase-js';
import './style.css';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const publicSupabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

document.getElementById('year').textContent = new Date().getFullYear();

// Contact requests are sent to the serverless API; no email provider key is exposed in the browser.
const requestForm = document.getElementById('requestForm');
requestForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const feedback = document.getElementById('formFeedback');
  const button = requestForm.querySelector('button[type="submit"]');
  const data = Object.fromEntries(new FormData(requestForm).entries());
  feedback.classList.remove('error');
  feedback.textContent = currentLang === 'id' ? 'Mengirim request...' : 'Sending request...';
  button.disabled = true;
  try {
    const response = await fetch('/api/requests', {
      method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(data)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Request could not be sent.');
    requestForm.reset();
    feedback.textContent = currentLang === 'id' ? 'Request berhasil dikirim. Terima kasih!' : 'Request sent successfully. Thank you!';
  } catch (error) {
    feedback.classList.add('error');
    feedback.textContent = currentLang === 'id' ? 'Gagal mengirim. Coba lagi beberapa saat.' : 'Could not send. Please try again later.';
  } finally { button.disabled = false; }
});

const translations = {
  id: {
    navAbout:'Tentang',navProjects:'Proyek',navSkills:'Keahlian',navContact:'Kontak',sayHello:'Hubungi saya',
    available:'SEDANG MEMBANGUN HAL BARU',hello:'Halo, saya',heroRole:'Web Developer <span class="muted-inline">&</span> Digital Creator',
    heroDesc:'Saya merancang dan membangun pengalaman digital yang modern, interaktif, dan berkesan.',
    viewWork:'Jelajahi karya',moreAbout:'Kenali saya',based:'BERBASIS DI',focus:'FOKUS',
    cardCaption:'Ide jadi pengalaman.',scroll:'GULIR UNTUK MENJELAJAH',
    aboutLabel:'TENTANG SAYA',aboutTitle:'Membangun ide menjadi <em>sesuatu yang nyata.</em>',
    aboutP1:'Saya adalah kreator digital yang tertarik pada pengembangan web, teknologi AI, dan desain antarmuka. Saya suka mengeksplorasi ide lalu mengubahnya menjadi produk digital yang bisa digunakan.',
    aboutP2:'Bagi saya, website yang baik bukan hanya terlihat menarik — tetapi juga terasa cepat, mudah digunakan, dan punya karakter.',
    aboutNote:'Selalu belajar. Selalu bereksperimen.',formName:'Nama',formType:'Jenis request',formMessage:'Pesan',projectsLabel:'KARYA PILIHAN',projectsTitle:'Eksperimen & <em>proyek.</em>',
    projectsSub:'Beberapa ide digital yang sedang dan pernah saya kembangkan.',
    vybeDesc:'Konsep aplikasi musik dengan pengalaman visual modern, untuk eksplorasi audio online dan offline.',
    askaraDesc:'Konsep asisten AI serbaguna dengan fokus pada pengalaman percakapan yang simpel dan intuitif.',
    traceDesc:'Konsep utilitas web untuk membaca metadata gambar dan membantu memahami informasi yang tersimpan di dalam file.',
    projectNote:'Catatan: kartu proyek ini adalah showcase konsep. Tambahkan tautan demo atau repositori setelah tersedia.',
    skillsLabel:'AREA EKSPLORASI',skillsTitle:'Tools untuk <em>mewujudkan ide.</em>',
    skill1:'Struktur & tampilan web',skill2:'Interaksi & logika web',skill3:'Eksperimen & otomasi',skill4:'Integrasi layanan digital',skill5:'Visual interaktif & animasi',
    contactLabel:'TERHUBUNG',contactKicker:'PUNYA IDE MENARIK?',contactTitle:'Mari buat sesuatu<br><em>yang berarti.</em>',
    contactDesc:'Terbuka untuk obrolan, kolaborasi, dan ide kreatif berikutnya.',contactButton:'Send a Request',
    emailHint:'Pesan akan masuk ke dashboard admin.',rights:'DIBUAT DENGAN RASA INGIN TAHU.',backTop:'KEMBALI KE ATAS ↑'
  },
  en: {
    navAbout:'About',navProjects:'Projects',navSkills:'Skills',navContact:'Contact',sayHello:'Say hello',
    available:'CURRENTLY BUILDING NEW THINGS',hello:'Hello, I’m',heroRole:'Web Developer <span class="muted-inline">&</span> Digital Creator',
    heroDesc:'I design and build modern, interactive, and memorable digital experiences.',
    viewWork:'Explore my work',moreAbout:'More about me',based:'BASED IN',focus:'FOCUS',
    cardCaption:'Ideas into experiences.',scroll:'SCROLL TO EXPLORE',
    aboutLabel:'ABOUT ME',aboutTitle:'Turning ideas into <em>something real.</em>',
    aboutP1:'I’m a digital creator interested in web development, AI technology, and interface design. I enjoy exploring ideas and turning them into useful digital products.',
    aboutP2:'To me, a good website should not only look great — it should also feel fast, intuitive, and full of character.',
    aboutNote:'Always learning. Always experimenting.',formName:'Name',formType:'Request type',formMessage:'Message',projectsLabel:'SELECTED WORK',projectsTitle:'Experiments & <em>projects.</em>',
    projectsSub:'A few digital ideas I’m currently developing or have explored.',
    vybeDesc:'A music app concept with a modern visual experience for exploring online and offline audio.',
    askaraDesc:'A versatile AI assistant concept focused on a simple and intuitive conversational experience.',
    traceDesc:'A web utility concept for reading image metadata and understanding information stored inside files.',
    projectNote:'Note: these project cards are concept showcases. Add live demo or repository links when available.',
    skillsLabel:'EXPLORATION AREAS',skillsTitle:'Tools to <em>bring ideas to life.</em>',
    skill1:'Web structure & styling',skill2:'Web interaction & logic',skill3:'Experiments & automation',skill4:'Digital service integration',skill5:'Interactive visuals & animation',
    contactLabel:'GET IN TOUCH',contactKicker:'HAVE AN INTERESTING IDEA?',contactTitle:'Let’s make something<br><em>meaningful.</em>',
    contactDesc:'Open to conversations, collaborations, and the next creative idea.',contactButton:'Send a Request',
    emailHint:'Your request will appear in the admin dashboard.',rights:'BUILT WITH CURIOSITY.',backTop:'BACK TO TOP ↑'
  }
};
let currentLang = 'id';
const langToggle = document.getElementById('langToggle');
langToggle.addEventListener('click', () => {
  currentLang = currentLang === 'id' ? 'en' : 'id';
  document.documentElement.lang = currentLang;
  langToggle.textContent = currentLang === 'id' ? 'EN' : 'ID';
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const value = translations[currentLang][el.dataset.i18n];
    if (value !== undefined) el.innerHTML = value;
  });
});

const menuToggle = document.getElementById('menuToggle');
const navLinks = document.querySelector('.nav-links');
menuToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));


// Public portfolio content: published projects and profile are read through Supabase RLS.
async function loadPublicContent() {
  if (!publicSupabase) return; // Static showcase remains as a graceful fallback.
  try {
    const [{data:profile},{data:projects}] = await Promise.all([
      publicSupabase.from('site_profile').select('display_name,headline,bio,avatar_url').eq('id',1).maybeSingle(),
      publicSupabase.from('projects').select('id,title,category,description,project_url,image_url,tags').eq('published',true).order('sort_order').order('created_at',{ascending:false})
    ]);
    if (profile) {
      const name = document.querySelector('.hero h1');
      if (name && profile.display_name) name.textContent = profile.display_name;
      const headline = document.getElementById('profileHeadline');
      if (headline && profile.headline) headline.textContent = profile.headline;
      const bio = document.getElementById('profileBio');
      if (bio && profile.bio) bio.textContent = profile.bio;
      if (profile.avatar_url) {
        const wrap = document.getElementById('profileAvatarWrap');
        const img = document.getElementById('profileAvatar');
        img.src = profile.avatar_url;
        wrap.hidden = false;
      }
    }
    if (projects && projects.length) {
      const grid = document.getElementById('projectGrid');
      grid.replaceChildren();
      projects.forEach((project,index) => {
        const card = document.createElement('article'); card.className='project-card';
        const art = document.createElement('div'); art.className='project-art dynamic-project-art';
        if (project.image_url) {
          const image = document.createElement('img'); image.src=project.image_url; image.alt=project.title; image.loading='lazy'; art.append(image);
        } else {
          const fallback = document.createElement('div'); fallback.className='dynamic-project-placeholder'; fallback.textContent=project.title; art.append(fallback);
        }
        const info = document.createElement('div'); info.className='project-info';
        const text = document.createElement('div');
        const type = document.createElement('span'); type.className='project-type'; type.textContent=String(index+1).padStart(2,'0')+' — '+(project.category||'PROJECT').toUpperCase();
        const title = document.createElement('h3'); title.textContent=project.title;
        text.append(type,title); info.append(text);
        if (project.project_url) {
          try { const url = new URL(project.project_url); if (url.protocol==='https:' || url.protocol==='http:') { const link=document.createElement('a');link.className='project-arrow';link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent='↗';info.append(link); } } catch {}
        }
        const desc=document.createElement('p');desc.textContent=project.description||'';
        const tags=document.createElement('div');tags.className='tag-row';
        (project.tags||[]).forEach(tag=>{const chip=document.createElement('span');chip.textContent=tag;tags.append(chip);});
        card.append(art,info,desc,tags);grid.append(card);
      });
    }
  } catch (error) {
    console.warn('Could not load portfolio content:', error);
  }
}
loadPublicContent();

// Lightweight interactive Three.js hero object.
const canvas = document.querySelector('#scene');
const visual = document.querySelector('#heroVisual');
let renderer, scene, camera, group, frameId;
let pointer = { x: 0, y: 0 };
let target = { x: 0, y: 0 };

try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setSize(visual.clientWidth, visual.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, visual.clientWidth / visual.clientHeight, 0.1, 100);
  camera.position.z = 6.2;
  group = new THREE.Group();
  scene.add(group);

  const geometry = new THREE.IcosahedronGeometry(1.45, 2);
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x8c7aff, metalness: 0.72, roughness: 0.22,
    transmission: 0.12, thickness: 1.2, clearcoat: 1, clearcoatRoughness: 0.12,
    flatShading: false
  });
  const core = new THREE.Mesh(geometry, material);
  group.add(core);

  const wire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.53, 1),
    new THREE.MeshBasicMaterial({ color: 0xc5f36b, wireframe: true, transparent: true, opacity: 0.24 })
  );
  group.add(wire);

  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xa99bff, transparent: true, opacity: 0.65 });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.008, 8, 140), ringMaterial);
  ring1.rotation.x = 1.1; ring1.rotation.y = 0.25; group.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.006, 8, 140), new THREE.MeshBasicMaterial({color:0xc5f36b,transparent:true,opacity:.48}));
  ring2.rotation.x = 0.25; ring2.rotation.y = 1.1; group.add(ring2);

  const starGeometry = new THREE.BufferGeometry();
  const positions = [];
  for (let i = 0; i < 420; i++) {
    const radius = 2.5 + Math.random() * 1.5;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions.push(radius*Math.sin(phi)*Math.cos(theta), radius*Math.sin(phi)*Math.sin(theta), radius*Math.cos(phi));
  }
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({color:0xd9d3ff,size:.018,transparent:true,opacity:.75}));
  group.add(stars);

  scene.add(new THREE.AmbientLight(0xffffff, 1.4));
  const keyLight = new THREE.PointLight(0xc5f36b, 28, 12); keyLight.position.set(3, 3, 4); scene.add(keyLight);
  const violetLight = new THREE.PointLight(0x7662ff, 35, 12); violetLight.position.set(-3, -2, 2); scene.add(violetLight);

  visual.addEventListener('pointermove', e => {
    const rect = visual.getBoundingClientRect();
    target.x = ((e.clientX - rect.left) / rect.width - .5) * 1.1;
    target.y = ((e.clientY - rect.top) / rect.height - .5) * 1.1;
  });
  visual.addEventListener('pointerleave', () => { target.x = 0; target.y = 0; });

  const resize = () => {
    const w = visual.clientWidth, h = visual.clientHeight;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  const animate = () => {
    frameId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    pointer.x += (target.x - pointer.x) * .035;
    pointer.y += (target.y - pointer.y) * .035;
    group.rotation.y = t * .13 + pointer.x * .45;
    group.rotation.x = Math.sin(t * .22) * .12 + pointer.y * .35;
    core.rotation.z = Math.sin(t * .18) * .08;
    ring1.rotation.z = t * .08;
    ring2.rotation.z = -t * .06;
    stars.rotation.y = -t * .025;
    renderer.render(scene, camera);
  };
  animate();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(frameId);
    else animate();
  });
} catch (error) {
  console.warn('3D scene could not start:', error);
  canvas.style.display = 'none';
  visual.classList.add('scene-fallback');
}
