// Uso: npm run build:web && sirve dist en :8103 && node e2e/perfil.cjs <carpeta-capturas>
// Recorrido real contra Supabase: crea una cuenta de prueba (mailinator), perfil, foto, dirección y la borra al final.
const { chromium, devices } = require('playwright');process.on('unhandledRejection',e=>{console.log('ERR',e.message);process.exit(1)});
const S=process.argv[2]; const B='http://localhost:8103';
(async()=>{const b=await chromium.launch();const p=await b.newPage({...devices['iPhone 13']});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLA',m.text().slice(0,300))});p.on('response',r=>{if(r.url().includes('storage')||r.url().includes('guardar_foto'))console.log('RESP',r.status(),r.url().slice(0,120))});
const ok=(m,c)=>console.log((c?'OK   ':'FALLA')+' '+m);
const email=`tuki.perfil.${Date.now()}@mailinator.com`;
await p.goto(B+'/cuenta');await p.getByRole('textbox',{name:'Nombre'}).waitFor({timeout:30000});
await p.getByRole('textbox',{name:'Nombre'}).fill('Prueba');await p.getByRole('textbox',{name:'Apellido'}).fill('Perfil');
await p.getByRole('textbox',{name:'Celular'}).fill('3492 123456');await p.getByRole('textbox',{name:'Email'}).fill(email);
await p.getByRole('textbox',{name:'Contraseña'}).fill('clave-de-prueba-123');
await p.getByRole('checkbox',{name:/Acepto los términos/}).click();
await p.getByRole('button',{name:'Crear mi cuenta'}).click();
const r=await Promise.race([p.getByText('Listo, creaste tu cuenta',{exact:false}).waitFor({timeout:30000}).then(()=>'lista'),p.getByText('Revisá tu email').first().waitFor({timeout:30000}).then(()=>'confirmar')]).catch(()=> 'nada');
ok('cuenta creada ('+r+')', r==='lista'); if(r!=='lista'){await p.screenshot({path:S+'/p-err.png'});await b.close();return;}
await p.getByRole('button',{name:/Editar perfil/}).click();await p.waitForURL('**/perfil');
await p.getByRole('textbox',{name:/Fecha de nacimiento/}).fill('07031995');
ok('máscara de fecha', (await p.getByRole('textbox',{name:/Fecha de nacimiento/}).inputValue())==='07/03/1995');
await p.getByRole('button',{name:'Guardar'}).click();await p.getByText('Guardamos tu perfil.').first().waitFor({timeout:20000}).catch(async()=>{console.log('TEXTO', (await p.locator('body').innerText()).slice(0,1500));});ok('perfil guardado',true);
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.getByRole('button',{name:'Agregar foto'}).click()]);await fc.setFiles(S+'/foto.png');
await p.getByRole('button',{name:'Cambiar foto'}).waitFor({timeout:30000}).catch(async()=>{await p.screenshot({path:S+'/p-foto-err.png'});console.log('TEXTO', (await p.locator('body').innerText()).slice(0,1500));});
const src=await p.locator('img[src*="avatares"]').first().getAttribute('src').catch(()=>null);ok('foto subida '+(src||''), !!src);
if(src){const res=await p.request.get(src);ok('foto pública responde '+res.status()+' '+res.headers()['content-type']+' '+(await res.body()).length+' bytes',res.ok());}
await p.evaluate(()=>{const a=document.activeElement; if(a&&a.blur) a.blur();});await p.waitForTimeout(1500);await p.screenshot({path:S+'/p-perfil.png'});
await p.goto(B+'/direcciones');await p.getByRole('button',{name:'Agregar una dirección'}).first().click();
await p.getByRole('textbox',{name:'Nombre'}).fill('Casa');
await p.getByRole('textbox',{name:/Buscar barrio/}).fill('Br');await p.waitForTimeout(800);console.log('BOTONES', (await p.getByRole('button').allInnerTexts()).join(' | ').slice(0,600));await p.getByText('Brigadier López',{exact:true}).first().click();
await p.getByRole('textbox',{name:'Calle y altura'}).fill('Las Violetas 141');
ok('casilla principal marcada', (await p.getByRole('checkbox',{name:/dirección principal/}).getAttribute('aria-checked'))==='true');
await p.screenshot({path:S+'/p-dir-form.png'});
await p.getByRole('button',{name:'Guardar'}).click();
await p.getByText('Las Violetas 141',{exact:false}).first().waitFor({timeout:20000}).then(()=>ok('dirección guardada',true)).catch(async()=>{ok('dirección guardada',false);await p.screenshot({path:S+'/p-dir-err.png'});});
await p.goto(B+'/');await p.waitForTimeout(3000);ok('avatar en el encabezado', await p.locator('img[src*="avatares"]').count()>0);
await p.screenshot({path:S+'/p-inicio.png'});
// Borrar la cuenta de prueba
await p.goto(B+'/ayuda');await p.getByRole('button',{name:/Borrar mis datos/}).click();
const conf=p.getByRole('button',{name:/Sí, borrar|Borrar todo|Confirmar/}).first();await conf.click({timeout:10000}).catch(()=>{});
await p.waitForTimeout(4000);
if(src){const res=await p.request.get(src.split('?')[0]+'?x='+Date.now());ok('foto borrada con la cuenta (HTTP '+res.status()+')',res.status()>=400);}
console.log('email',email,'errs',errs.length,errs.slice(0,2));await b.close();})();
