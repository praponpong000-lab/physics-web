/* SHM simulation for chapter 8. Formulas from the teacher's slides:
   x = A sin(wt + p) (slide 15), v = Aw cos(wt + p) (slide 23), a = -Aw^2 sin(wt + p) (slide 29), w = 2*pi*f (slide 13). */
(function(){
  "use strict";
  var $=function(id){return document.getElementById(id)};
  var C={x:"#2457c5",v:"#0d8458",a:"#c0336f",ink:"#0F172A",grid:"#E2E8F0",muted:"#64748B",c:"#FF5A5F"};
  var st={A:0.20,f:0.50,p:0,t:0,run:false,last:0};
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  var stage=$("stage"),graph=$("graph");
  function fit(cv,ratio){var w=cv.clientWidth,d=window.devicePixelRatio||1;cv.width=w*d;cv.height=w*ratio*d;cv.style.height=(w*ratio)+"px";var g=cv.getContext("2d");g.setTransform(d,0,0,d,0,0);return {g:g,w:w,h:w*ratio}}
  function vals(t){var w=2*Math.PI*st.f,th=w*t+st.p;return {w:w,th:th,x:st.A*Math.sin(th),v:st.A*w*Math.cos(th),a:-st.A*w*w*Math.sin(th)}}
  function arrow(g,x1,y,x2,col,lab){if(Math.abs(x2-x1)<3)return;g.strokeStyle=col;g.fillStyle=col;g.lineWidth=3;g.beginPath();g.moveTo(x1,y);g.lineTo(x2,y);g.stroke();var s=Math.sign(x2-x1);g.beginPath();g.moveTo(x2,y);g.lineTo(x2-9*s,y-6);g.lineTo(x2-9*s,y+6);g.fill();g.font="600 14px Mitr, sans-serif";g.fillText(lab,x2+(s>0?4:-14),y+5)}
  function drawStage(){
    var o=fit(stage,0.72),g=o.g,W=o.w,H=o.h,s=vals(st.t);
    var cx=W/2,R=Math.min(W*0.34,H*0.30),cy=R+20,scale=R/0.30,r=st.A*scale;
    g.clearRect(0,0,W,H);
    // reference circle
    g.strokeStyle=C.grid;g.lineWidth=2;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();
    var px=cx+r*Math.sin(s.th),py=cy-r*Math.cos(s.th);
    g.strokeStyle=C.muted;g.setLineDash([4,4]);g.beginPath();g.moveTo(cx,cy);g.lineTo(px,py);g.moveTo(px,py);g.lineTo(px,H-46);g.stroke();g.setLineDash([]);
    g.fillStyle=C.c;g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.arc(px,py,8,0,7);g.fill();g.stroke();
    g.fillStyle=C.muted;g.font="13px Prompt, sans-serif";g.fillText("จุดบนวงกลมรัศมี A",8,18);
    // track, wall, spring, block
    var ty=H-30,wall=12;g.fillStyle="#CBD5E1";g.fillRect(wall-8,ty-46,8,52);g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.moveTo(wall-8,ty+6);g.lineTo(W-6,ty+6);g.stroke();
    var bw=46,bx=px-bw/2,n=14,sx=wall,ex=bx,yy=ty-18;g.strokeStyle=C.muted;g.lineWidth=2;g.beginPath();g.moveTo(sx,yy);
    for(var i=1;i<=n;i++){g.lineTo(sx+(ex-sx)*i/n,yy+(i===n?0:(i%2?-9:9)))}g.stroke();
    g.fillStyle="#FFE3E4";g.strokeStyle=C.ink;g.lineWidth=2.5;g.beginPath();g.roundRect?g.roundRect(bx,ty-38,bw,38,8):g.rect(bx,ty-38,bw,38);g.fill();g.stroke();
    // equilibrium + extremes
    g.setLineDash([3,4]);g.strokeStyle=C.ink;g.beginPath();g.moveTo(cx,ty-56);g.lineTo(cx,ty+8);g.stroke();g.strokeStyle=C.a;[cx-r,cx+r].forEach(function(e){g.beginPath();g.moveTo(e,ty-56);g.lineTo(e,ty+8);g.stroke()});g.setLineDash([]);
    g.fillStyle=C.ink;g.font="12px Prompt, sans-serif";g.textAlign="center";g.fillText("สมดุล",cx,ty+22);g.fillStyle=C.a;g.fillText("−A",cx-r,ty+22);g.fillText("+A",cx+r,ty+22);g.textAlign="left";
    // vectors
    var vmax=st.A*s.w,amax=st.A*s.w*s.w;
    arrow(g,px,ty-58,px+s.v/vmax*48,C.v,"v");arrow(g,px,ty-74,px+s.a/amax*48,C.a,"a");
  }
  function drawGraph(){
    var o=fit(graph,0.78),g=o.g,W=o.w,H=o.h,T=1/st.f,span=2*T,L=26,Rr=W-8,rows=[["x",C.x,"x"],["v",C.v,"v"],["a",C.a,"a"]],rh=H/3;
    g.clearRect(0,0,W,H);
    var tc=st.t%span;
    rows.forEach(function(r,k){
      var y0=rh*k+rh/2,amp=rh*0.36;
      g.strokeStyle=C.grid;g.lineWidth=1;g.beginPath();g.moveTo(L,y0);g.lineTo(Rr,y0);g.stroke();
      for(var q=1;q<=8;q++){var gx=L+(Rr-L)*q/8;g.beginPath();g.moveTo(gx,y0-amp);g.lineTo(gx,y0+amp);g.stroke()}
      g.fillStyle=r[1];g.font="600 15px Mitr, sans-serif";g.fillText(r[0],6,y0+5);
      g.strokeStyle=r[1];g.lineWidth=2.5;g.beginPath();
      for(var i=0;i<=200;i++){var tt=span*i/200,s=vals(tt),val=r[2]==="x"?s.x/st.A:r[2]==="v"?s.v/(st.A*s.w):s.a/(st.A*s.w*s.w),X=L+(Rr-L)*i/200,Y=y0-val*amp;i?g.lineTo(X,Y):g.moveTo(X,Y)}g.stroke();
      var sn=vals(tc),cv=r[2]==="x"?sn.x/st.A:r[2]==="v"?sn.v/(st.A*sn.w):sn.a/(st.A*sn.w*sn.w),CX=L+(Rr-L)*tc/span;
      g.fillStyle="#fff";g.strokeStyle=r[1];g.lineWidth=2.5;g.beginPath();g.arc(CX,y0-cv*amp,5.5,0,7);g.fill();g.stroke();
    });
    var CX=L+(Rr-L)*tc/span;g.strokeStyle=C.ink;g.lineWidth=1;g.setLineDash([3,3]);g.beginPath();g.moveTo(CX,4);g.lineTo(CX,H-14);g.stroke();g.setLineDash([]);
    g.fillStyle=C.muted;g.font="12px Prompt, sans-serif";g.textAlign="center";[["T/2",2],["T",4],["3T/2",6],["2T",8]].forEach(function(m){g.fillText(m[0],L+(Rr-L)*m[1]/8,H-2)});g.textAlign="left";
  }
  function fmt(n,d){var s=n.toFixed(d);return s==="-0.00"||s==="-0.0"?s.slice(1):s}
  function readout(){var s=vals(st.t);$("rx").textContent=fmt(s.x,2)+" m";$("rv").textContent=fmt(s.v,2)+" m/s";$("ra").textContent=fmt(s.a,2)+" m/s²";
    $("rt").textContent=fmt(st.t,2)+" s";$("rT").textContent=fmt(1/st.f,2)+" s";$("rw").textContent=fmt(s.w,2)+" rad/s";$("rvm").textContent=fmt(st.A*s.w,2)+" m/s";$("ram").textContent=fmt(st.A*s.w*s.w,2)+" m/s²"}
  function draw(){drawStage();drawGraph();readout()}
  function loop(now){if(!st.run)return;var dt=Math.min(0.05,(now-st.last)/1000);st.last=now;st.t+=dt;draw();requestAnimationFrame(loop)}
  function setRun(r){st.run=r;$("play").textContent=r?"หยุด":"เล่น";$("play").setAttribute("aria-pressed",String(r));if(r){st.last=performance.now();requestAnimationFrame(loop)}}
  $("A").addEventListener("input",function(e){st.A=+e.target.value;$("oA").textContent=st.A.toFixed(2)+" m";draw()});
  $("f").addEventListener("input",function(e){st.f=+e.target.value;$("of").textContent=st.f.toFixed(2)+" Hz";draw()});
  Array.prototype.forEach.call(document.querySelectorAll("[data-p]"),function(b){b.addEventListener("click",function(){st.p=+b.dataset.p*Math.PI;document.querySelectorAll("[data-p]").forEach(function(o){o.setAttribute("aria-pressed",String(o===b))});draw()})});
  $("play").addEventListener("click",function(){setRun(!st.run)});
  $("step").addEventListener("click",function(){setRun(false);st.t+=1/st.f/8;draw()});
  $("reset").addEventListener("click",function(){setRun(false);st.t=0;draw()});
  window.addEventListener("resize",draw);
  document.addEventListener("visibilitychange",function(){if(document.hidden&&st.run)setRun(false)});
  draw();if(!reduce)setRun(true);
})();
