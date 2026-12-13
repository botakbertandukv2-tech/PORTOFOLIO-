import { createClient } from '@supabase/supabase-js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const allowedCategories = new Set(['Collaboration','Question','Project inquiry','Other']);

export default async function handler(req, res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow','POST');
    return res.status(405).json({error:'Method not allowed'});
  }
  const {name,email,category,message,website} = req.body || {};
  // Honeypot field: bots often fill hidden fields.
  if (website) return res.status(200).json({ok:true});
  if (typeof name !== 'string' || name.trim().length < 2 || name.length > 80)
    return res.status(400).json({error:'Invalid name'});
  if (typeof email !== 'string' || email.length > 254 || !emailPattern.test(email))
    return res.status(400).json({error:'Invalid email'});
  if (typeof message !== 'string' || message.trim().length < 5 || message.length > 3000)
    return res.status(400).json({error:'Invalid message'});
  if (!allowedCategories.has(category)) return res.status(400).json({error:'Invalid category'});

  const {SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,RESEND_API_KEY,ADMIN_NOTIFICATION_EMAIL,RESEND_FROM_EMAIL} = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY)
    return res.status(500).json({error:'Server is not configured'});
  const supabase = createClient(SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
  const payload={name:name.trim(),email:email.trim().toLowerCase(),category,message:message.trim(),status:'new'};
  const {data,error}=await supabase.from('requests').insert(payload).select('id,created_at').single();
  if(error){console.error('Request insert failed:',error.message);return res.status(500).json({error:'Could not save request'});}

  // Notification is best-effort: saved requests remain available in the dashboard even if email delivery fails.
  if (RESEND_API_KEY && ADMIN_NOTIFICATION_EMAIL && RESEND_FROM_EMAIL) {
    try {
      const safe = (s) => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
      const html=`<h2>New portfolio request</h2><p><b>From:</b> ${safe(payload.name)} (${safe(payload.email)})</p><p><b>Category:</b> ${safe(payload.category)}</p><p><b>Message:</b></p><p>${safe(payload.message).replace(/\n/g,'<br>')}</p><p>Open your Reno admin dashboard to manage this request.</p>`;
      const response=await fetch('https://api.resend.com/emails',{
        method:'POST',
        headers:{'Authorization':`Bearer ${RESEND_API_KEY}`,'Content-Type':'application/json'},
        body:JSON.stringify({from:RESEND_FROM_EMAIL,to:[ADMIN_NOTIFICATION_EMAIL],subject:`New portfolio request from ${payload.name}`,html,reply_to:payload.email})
      });
      if(!response.ok)console.error('Resend notification failed:',await response.text());
    } catch(err) { console.error('Email notification error:',err); }
  }
  return res.status(201).json({ok:true,id:data.id});
}
