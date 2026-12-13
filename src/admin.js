import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const $ = (id) => document.getElementById(id);
let currentUser = null;
let projectsCache = [];
let profileCache = null;

function message(id, text, error=false) {
  const el=$(id); if (!el) return;
  el.textContent=text; el.classList.toggle('error', error);
}
function requireConfig() {
  if (!supabase) {
    message('loginMessage','Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di Vercel.',true);
    $('googleLogin').disabled=true;
    return false;
  }
  return true;
}
async function checkSession() {
  if (!requireConfig()) return;
  const {data:{session}}=await supabase.auth.getSession();
  if (session) await activateSession(session.user);
  supabase.auth.onAuthStateChange((_event, session) => {
    if (session) setTimeout(()=>activateSession(session.user),0);
    else showLogin();
  });
}
async function activateSession(user) {
  const {data:isAdmin,error}=await supabase.rpc('is_portfolio_admin');
  if (error || isAdmin !== true) {
    await supabase.auth.signOut();
    showLogin();
    message('loginMessage','Akun Google ini belum diberi akses admin. Tambahkan email ke tabel admin_users melalui SQL Editor.',true);
    return;
  }
  currentUser=user;
  $('loginView').hidden=true; $('dashboardView').hidden=false;
  $('adminEmail').textContent=user.email || '';
  await Promise.all([loadRequests(),loadProjects(),loadProfile()]);
}
function showLogin(){ $('dashboardView').hidden=true; $('loginView').hidden=false; currentUser=null; }
$('googleLogin').addEventListener('click',async()=>{
  if(!requireConfig())return;
  message('loginMessage','Redirecting to Google...');
  const {error}=await supabase.auth.signInWithOAuth({
    provider:'google',
    options:{redirectTo:window.location.origin+'/admin.html',queryParams:{access_type:'offline',prompt:'select_account'}}
  });
  if(error)message('loginMessage',error.message,true);
});
$('logoutBtn').addEventListener('click',async()=>{await supabase.auth.signOut();showLogin();});
document.querySelectorAll('.tab').forEach(btn=>btn.addEventListener('click',()=>{
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b===btn));
  ['requests','projects','profile'].forEach(name=>$(name+'Panel').hidden=name!==btn.dataset.tab);
}));
$('refreshRequests').addEventListener('click',loadRequests);

async function loadRequests(){
  const box=$('requestList'); box.innerHTML='<p class="muted">Loading...</p>';
  const {data,error}=await supabase.from('requests').select('*').order('created_at',{ascending:false}).limit(100);
  if(error){box.textContent='Could not load requests: '+error.message;return;}
  $('requestCount').textContent=data.length;
  $('newRequestCount').textContent=data.filter(x=>x.status==='new').length;
  if(!data.length){box.innerHTML='<p class="muted">No requests yet. New messages will appear here.</p>';return;}
  box.innerHTML='';
  data.forEach(item=>{
    const card=document.createElement('article');card.className='request-card';
    const top=document.createElement('div');top.className='request-top';
    const identity=document.createElement('div');
    const name=document.createElement('strong');name.textContent=item.name+' · ';
    const email=document.createElement('a');email.href='mailto:'+item.email;email.textContent=item.email;email.className='request-meta';
    identity.append(name,email);
    const status=document.createElement('span');status.className='status';status.textContent=item.status.toUpperCase();
    top.append(identity,status);
    const meta=document.createElement('div');meta.className='request-meta';meta.textContent=(item.category||'General')+' · '+new Date(item.created_at).toLocaleString();
    const body=document.createElement('p');body.textContent=item.message;
    const actions=document.createElement('div');actions.className='request-actions';
    const reply=document.createElement('button');reply.textContent='Reply by email';reply.addEventListener('click',()=>window.location.href='mailto:'+encodeURIComponent(item.email)+'?subject='+encodeURIComponent('Re: Your request to Reno'));
    const mark=document.createElement('button');mark.textContent=item.status==='done'?'Mark as new':'Mark as done';
    mark.addEventListener('click',async()=>{const next=item.status==='done'?'new':'done';const {error}=await supabase.from('requests').update({status:next}).eq('id',item.id);if(error)alert(error.message);else loadRequests();});
    const del=document.createElement('button');del.textContent='Delete';del.addEventListener('click',async()=>{if(!confirm('Delete this request permanently?'))return;const {error}=await supabase.from('requests').delete().eq('id',item.id);if(error)alert(error.message);else loadRequests();});
    actions.append(reply,mark,del);card.append(top,meta,body,actions);box.append(card);
  });
}
async function loadProjects(){
  const {data,error}=await supabase.from('projects').select('*').order('sort_order').order('created_at',{ascending:false});
  if(error){$('projectList').textContent=error.message;return;}
  projectsCache=data||[];$('projectCount').textContent=projectsCache.length;
  const box=$('projectList');box.innerHTML='';
  projectsCache.forEach(p=>{
    const row=document.createElement('div');row.className='project-row';
    const left=document.createElement('div');left.className='project-left';
    const img=document.createElement('img');img.className='project-thumb';img.alt='';img.src=p.image_url||'';
    const details=document.createElement('div');const title=document.createElement('strong');title.textContent=p.title;
    const sub=document.createElement('small');sub.textContent=(p.category||'Project')+' · '+(p.published?'Published':'Draft');
    details.append(title,sub);left.append(img,details);
    const actions=document.createElement('div');actions.className='project-row-actions';
    const edit=document.createElement('button');edit.className='outline-btn';edit.textContent='Edit';edit.addEventListener('click',()=>editProject(p));
    const remove=document.createElement('button');remove.className='delete-btn';remove.textContent='Delete';remove.addEventListener('click',()=>deleteProject(p));
    actions.append(edit,remove);row.append(left,actions);box.append(row);
  });
}
$('newProjectBtn').addEventListener('click',()=>{const f=$('projectForm');f.reset();f.elements.id.value='';f.hidden=false;});
$('cancelProject').addEventListener('click',()=>{$('projectForm').hidden=true;});
function editProject(p){const f=$('projectForm');f.hidden=false;for(const key of ['id','title','category','description','project_url'])f.elements[key].value=p[key]||'';f.elements.tags.value=(p.tags||[]).join(', ');f.elements.published.checked=!!p.published;}
async function deleteProject(p){if(!confirm('Delete '+p.title+'?'))return;const {error}=await supabase.from('projects').delete().eq('id',p.id);if(error)alert(error.message);else loadProjects();}
async function uploadImage(file,path){
  if(!file)return null;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Only JPG, PNG, or WebP images are accepted.');
  if(file.size>5*1024*1024)throw new Error('Image must be 5 MB or smaller.');
  const safeName=file.name.toLowerCase().replace(/[^a-z0-9.-]/g,'-');
  const objectPath=path+'/'+crypto.randomUUID()+'-'+safeName;
  const {error}=await supabase.storage.from('portfolio').upload(objectPath,file,{cacheControl:'3600',upsert:false});
  if(error)throw error;
  return supabase.storage.from('portfolio').getPublicUrl(objectPath).data.publicUrl;
}
$('projectForm').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.currentTarget;message('projectMessage','Saving...');
  try{
    const id=f.elements.id.value;const old=projectsCache.find(p=>p.id===id);
    let image_url=old?.image_url||null;
    const file=f.elements.image.files[0];if(file)image_url=await uploadImage(file,'projects');
    const payload={title:f.elements.title.value.trim(),category:f.elements.category.value.trim(),description:f.elements.description.value.trim(),project_url:f.elements.project_url.value.trim()||null,tags:f.elements.tags.value.split(',').map(x=>x.trim()).filter(Boolean),published:f.elements.published.checked,image_url};
    const result=id?await supabase.from('projects').update(payload).eq('id',id):await supabase.from('projects').insert(payload);
    if(result.error)throw result.error;
    f.hidden=true;message('projectMessage','Saved successfully.');await loadProjects();
  }catch(err){message('projectMessage',err.message,true);}
});
async function loadProfile(){
  const {data,error}=await supabase.from('site_profile').select('*').eq('id',1).maybeSingle();
  if(error){message('profileMessage',error.message,true);return;}
  profileCache=data;
  if(data){const f=$('profileForm');for(const key of ['display_name','headline','bio','contact_email'])f.elements[key].value=data[key]||'';if(data.avatar_url)$('avatarPreview').innerHTML='<img src="'+data.avatar_url+'" alt="Current profile photo">';}
}
$('profileForm').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.currentTarget;message('profileMessage','Saving...');
  try{
    let avatar_url=profileCache?.avatar_url||null;const file=f.elements.avatar.files[0];if(file)avatar_url=await uploadImage(file,'profile');
    const payload={id:1,display_name:f.elements.display_name.value.trim(),headline:f.elements.headline.value.trim(),bio:f.elements.bio.value.trim(),contact_email:f.elements.contact_email.value.trim(),avatar_url,updated_at:new Date().toISOString()};
    const {error}=await supabase.from('site_profile').upsert(payload);if(error)throw error;
    message('profileMessage','Profile updated.');await loadProfile();
  }catch(err){message('profileMessage',err.message,true);}
});
checkSession();
