/* Shared behavior: mobile menu, lightbox, mock form note, work-page filter chips,
   and (Monochrome look only) color-on-hover / most-in-view / tap-to-color. */
(function(){
  var d=document, root=d.documentElement; root.classList.add('js');
  var look=(d.body.getAttribute('data-look')||'');
  var fine=window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var monoTouch=(look==='mono') && !fine;

  /* ---- mobile menu ---- */
  var tg=d.querySelector('.menu-toggle'), hd=tg&&tg.closest('header');
  function setMenu(o){ if(!hd) return; hd.classList.toggle('open',o); tg.setAttribute('aria-expanded',o?'true':'false'); }
  if(tg){
    tg.addEventListener('click',function(){ setMenu(!hd.classList.contains('open')); });
    d.addEventListener('keydown',function(e){ if(e.key==='Escape') setMenu(false); });
    [].forEach.call(hd.querySelectorAll('nav a'),function(a){ a.addEventListener('click',function(){ setMenu(false); }); });
    var mq=window.matchMedia('(min-width: 901px)');
    (mq.addEventListener?mq.addEventListener.bind(mq,'change'):mq.addListener.bind(mq))(function(){ setMenu(false); });
  }

  /* ---- mock forms ---- */
  [].forEach.call(d.querySelectorAll('form[data-mock]'),function(f){
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var n=f.querySelector('.form-note');
      if(!n){ n=d.createElement('p'); n.className='form-note'; n.setAttribute('role','status'); f.appendChild(n); }
      n.textContent='Mockup only: this form is not connected yet, so nothing was sent. (Placeholder email: hello@your-domain.com)';
    });
  });

  /* ---- filter chips (Classic Minimal work page) ---- */
  var chips=d.querySelectorAll('#chips button');
  [].forEach.call(chips,function(b){ b.addEventListener('click',function(){
    [].forEach.call(chips,function(x){ x.classList.remove('on'); x.removeAttribute('aria-pressed'); });
    b.classList.add('on'); b.setAttribute('aria-pressed','true');
    var f=b.getAttribute('data-f');
    [].forEach.call(d.querySelectorAll('#grid figure'),function(fig){
      fig.hidden=!(f==='all'||fig.getAttribute('data-c').split(' ').indexOf(f)>-1);
    });
  });});

  /* ---- Monochrome: color on hover (CSS), most-in-view + tap on touch ---- */
  if(look==='mono'){
    var plates=[].slice.call(d.querySelectorAll('.bw'));
    if(monoTouch && 'IntersectionObserver' in window){
      var ratios=new Map(), vh=function(){return window.innerHeight||600;};
      var update=function(){
        var best=null,bestS=-1;
        ratios.forEach(function(r,el){
          if(r<=0.35) return;
          var b=el.getBoundingClientRect(), c=Math.abs((b.top+b.bottom)/2-vh()/2)/vh();
          var s=Math.round(r*10)/10 - c*0.05;
          if(s>bestS){bestS=s;best=el;}
        });
        plates.forEach(function(el){
          var on=(el===best);
          if(el.getAttribute('data-tap')==='on') on=true;
          if(el.getAttribute('data-tap')==='off') on=false;
          el.classList.toggle('in-color',on);
        });
      };
      var io=new IntersectionObserver(function(entries){
        entries.forEach(function(e){ ratios.set(e.target,e.intersectionRatio); }); update();
      },{threshold:[0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1]});
      var tick=false; window.addEventListener('scroll',function(){ if(tick) return; tick=true; requestAnimationFrame(function(){ tick=false; update(); }); },{passive:true});
      plates.forEach(function(el){
        io.observe(el);
        el.addEventListener('click',function(e){
          if(e.target.closest('.lb-open')) return;
          el.setAttribute('data-tap', el.classList.contains('in-color')?'off':'on'); update();
        });
      });
    }
  }

  /* ---- lightbox ---- */
  var box=null, fig, im, cap, cnt, list=[], cur=0, lastFocus=null;
  function build(){
    box=d.createElement('div'); box.className='lightbox'; box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true'); box.setAttribute('aria-label','Photo viewer');
    box.innerHTML='<span class="lb-count" aria-hidden="true"></span><button type="button" class="lb-close" aria-label="Close">&times;</button><button type="button" class="lb-prev" aria-label="Previous photo">&#8249;</button><figure><img alt=""><figcaption></figcaption></figure><button type="button" class="lb-next" aria-label="Next photo">&#8250;</button>';
    d.body.appendChild(box);
    fig=box.querySelector('figure'); im=box.querySelector('img'); cap=box.querySelector('figcaption'); cnt=box.querySelector('.lb-count');
    if(look==='mono'){
      fig.classList.add('bw');
      if(monoTouch){ fig.addEventListener('click',function(){ fig.classList.toggle('in-color'); }); }
    }
    box.addEventListener('click',function(e){ if(e.target===box) close(); });
    box.querySelector('.lb-close').addEventListener('click',close);
    box.querySelector('.lb-prev').addEventListener('click',function(){ show(cur-1); });
    box.querySelector('.lb-next').addEventListener('click',function(){ show(cur+1); });
    var x0=null;
    box.addEventListener('touchstart',function(e){ x0=e.changedTouches[0].clientX; },{passive:true});
    box.addEventListener('touchend',function(e){ if(x0===null) return; var dx=e.changedTouches[0].clientX-x0; x0=null; if(Math.abs(dx)>60) show(cur+(dx<0?1:-1)); },{passive:true});
    d.addEventListener('keydown',function(e){
      if(!box.classList.contains('on')) return;
      if(e.key==='Escape') close();
      else if(e.key==='ArrowLeft') show(cur-1);
      else if(e.key==='ArrowRight') show(cur+1);
      else if(e.key==='Tab'){
        var f=[].slice.call(box.querySelectorAll('button')), i=f.indexOf(d.activeElement);
        e.preventDefault(); f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();
      }
    });
  }
  function show(i){
    cur=(i+list.length)%list.length; var a=list[cur], t=a.querySelector('img');
    im.src=a.getAttribute('href'); im.alt=t?t.alt:''; cap.textContent=a.getAttribute('data-cap')||(t?t.alt:'');
    cnt.textContent=(cur+1)+' / '+list.length;
    if(look==='mono'){ fig.classList.remove('in-color'); }
    var one=list.length<2; box.querySelector('.lb-prev').style.display=one?'none':''; box.querySelector('.lb-next').style.display=one?'none':'';
  }
  function open(a){
    if(!box) build();
    list=[].slice.call(d.querySelectorAll('a.lb')).filter(function(x){ return !x.closest('[hidden]'); });
    lastFocus=d.activeElement; show(Math.max(0,list.indexOf(a)));
    box.classList.add('on'); d.body.classList.add('lb-lock'); box.querySelector('.lb-close').focus();
  }
  function close(){ box.classList.remove('on'); d.body.classList.remove('lb-lock'); if(lastFocus&&lastFocus.focus) lastFocus.focus(); }
  d.addEventListener('click',function(e){
    var ob=e.target.closest&&e.target.closest('.lb-open');
    if(ob){ e.preventDefault(); var a0=ob.parentNode.querySelector('a.lb'); if(a0) open(a0); return; }
    var a=e.target.closest&&e.target.closest('a.lb');
    if(!a) return;
    e.preventDefault();
    if(monoTouch) return;          // on touch, tapping a Monochrome photo toggles color; use the "View larger" button
    open(a);
  });
})();
