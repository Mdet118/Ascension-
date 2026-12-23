// Individual parts of the miniature move independently. No rendering loop.
(function(){
  const props={
    sword:'<path fill="#f7eed5" d="M-3 1V-46L0-56 3-46V1Z"/><path fill="#839ca9" d="M0-49L3-45V-4H0Z"/><path d="M-11-5H11V-2H2V13H-2V-2H-11Z"/>',
    axe:'<path d="M-2 12V-42H2V12Z"/><path fill="#bcc7c9" d="M-13-46Q0-37 11-45Q18-35 11-25Q0-34-13-24Q-7-34-13-46Z"/>',
    shield:'<path d="M-19-27L0-32 19-27V-6Q19 8 0 19Q-19 8-19-6Z"/><path fill="#253944" d="M-16-25L0-29 16-25V-6Q16 6 0 16Q-16 6-16-6Z"/><path d="M0-24L5-10 13-6 5-3 0 9-5-3-13-6-5-10Z"/>',
    law:'<path fill="#edd4a0" d="M-13-31H13V3H-13Z"/><path d="M-15-33H15V-29H-15ZM-15 0H15V4H-15Z"/><path fill="none" d="M-8-23H8M-8-18H8M-8-13H4"/><circle cx="7" cy="-3" r="5" fill="#a4392c"/>',
    quill:'<path fill="#fff2c7" d="M0 4Q-12-28 8-48L11-31 7-25 11-26Q10-14 0 4Z"/><path d="M7-38L-3 10"/>',
    key:'<circle cy="-25" r="8"/><circle cy="-25" r="4" fill="#563d27"/><path d="M-2-18H2V-6H8V-2H2V3H-2Z"/>',
    crown:'<path d="M-17-19L-8-11 0-23 8-11 17-19 13-2H-13Z"/><path fill="#a84429" d="M0-15L4-10 0-5-4-10Z"/>',
    coin:'<circle r="10" cy="-10"/><circle r="7" cy="-10" fill="#b47124"/><path d="M0-16L4-10 0-4-4-10Z"/>',
    stone:'<path fill="#82929a" d="M-10 0L-8-30 1-36 10-28 11 1Z"/><path fill="none" stroke="#ffe398" d="M0-27V-6M-6-17L0-22 6-17 0-12Z"/>',
    grain:'<path d="M0 4V-32M0-32Q-6-40 0-44Q6-40 0-32ZM0-26Q-10-26-9-36ZM0-26Q10-26 9-36ZM0-16Q-10-16-9-26ZM0-16Q10-16 9-26ZM0-6Q-10-6-9-16ZM0-6Q10-6 9-16Z"/>',
    ship:'<path d="M-19-9H19L10 0H-12ZM0-9V-35H2V-9Z"/><path fill="#e5e0c3" d="M-3-30V-12H-16ZM5-32Q13-26 16-12H5Z"/>',
    bow:'<path fill="none" stroke="#edba64" stroke-width="2" d="M-5-42Q20-12-5 18"/><path fill="none" d="M-5-42V18M-16-12H15L10-15V-9L15-12"/>',
    falcon:'<path d="M-4-15Q-5-27 7-24L12-19 6-19 3-3H-4L-9 7Z"/><path class="wing" fill="#cc9d64" d="M2-10Q-10-10-22-33L-5-26Z"/>',
    leaf:'<path fill="#88b873" d="M0 4V-23Q-6-35 2-40Q11-29 0-23ZM0-8Q-14-8-14-24Q0-22 0-8ZM0-13Q14-13 13-28Q0-25 0-13Z"/>',
    hammer:'<path d="M-2-37H2V12H-2Z"/><path fill="#b6bdbe" d="M-14-42H13V-29H-14Z"/><path d="M-5-42H4V-29H-5Z"/>',
    lantern:'<path d="M-10-25L0-33 10-25 7-3H-7Z"/><path class="flame" fill="#fff198" d="M-7-23H7L5-6H-5Z"/>',
    fire:'<path d="M-2 10L-5-18H5L2 10Z"/><path class="flame" fill="#ff913c" d="M0-17Q-18-20-6-42L-3-30Q5-37 3-51Q22-22 0-17Z"/>',
    vial:'<path fill="#75b481" d="M-4-30H4V-21Q21-1 0 0Q-21-1-4-21Z"/><path d="M-5-32H5V-27H-5Z"/><path d="M-6-14H6" stroke="#ecff9b"/>'
  };
  const gestures={
    law:'scaleY(.05)',quill:'rotate(-54deg)',key:'rotateY(155deg)',coin:'translateY(-40px) rotateY(360deg)',
    shield:'translate(-23px,-10px) scale(1.24)',hammer:'rotate(-74deg)',axe:'rotate(-63deg)',sword:'rotate(-36deg)',
    fire:'rotate(16deg)',ship:'rotate(-17deg) translateY(-6px)',bow:'rotate(-30deg)',lantern:'rotate(28deg)',
    crown:'translateY(-23px)',stone:'rotateY(70deg)',falcon:'translate(-18px,-37px)',leaf:'scale(.25)',vial:'rotate(-30deg)',grain:'rotate(20deg)'
  };
  function stage(el,l,c){
    el.innerHTML=Portraits.portraitSVG(l.id,300);
    const svg=el.firstElementChild;
    // Namespace the gradients because the same lord can also be in the roster.
    for(const grad of svg.querySelectorAll('linearGradient,radialGradient')){
      const id=grad.id;
      grad.id='hero-'+id;
      for(const n of svg.querySelectorAll('[fill="url(#'+id+')"]')) n.setAttribute('fill','url(#hero-'+id+')');
    }
    const {skin,cloth}=Portraits.features(l.id);
    svg.insertAdjacentHTML('beforeend','<g transform="translate(93 104)"><g class="arm" stroke="#462f21" stroke-width="1.1" stroke-linejoin="round">'+
      '<path fill="'+cloth+'" d="M-6 5L7 1 25 30 10 41Z"/><g class="token" fill="#fbd078">'+props[c.prop]+'</g>'+
      '<path fill="'+skin+'" d="M-7 2Q-9-6-2-5L5-3 8 3 2 8-5 7Z"/><path fill="#cc9b58" d="M-6 8L6 3 9 8-4 13Z"/></g></g>');
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animate=(selector,frames,options)=>svg.querySelector(selector)?.animate(frames,options);
    const timing={duration:c.speed,easing:'ease-in-out'};
    const turn='rotate('+c.turn+'deg)';
    animate('.sitter',[{transform:'rotate(0deg)'},{transform:turn+' translateY('+c.bow+'px)',offset:.32},
      {transform:'rotate('+(-c.turn/2)+'deg)',offset:.74},{transform:'rotate(0deg)'}],timing);
    animate('.arm',[{transform:'translate(15px,48px)'},{transform:'translate(-4px,-'+c.reach+'px) rotate('+(-c.turn)+'deg)',offset:.47},{transform:'translate(0,0)'}],timing);
    const action=gestures[c.prop],rest='none';
    const from=['law','leaf'].includes(c.prop);
    animate('.token',[{transform:from?action:rest},{transform:from?rest:action,offset:.48},{transform:rest}],{duration:c.speed*.72,delay:c.speed*.22,easing:'ease-in-out'});
  }
  window.LordStage={stage};
})();
