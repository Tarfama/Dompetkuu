window.addEventListener("load",function(){
  setTimeout(function(){
    var s=document.getElementById("splash");
    if(!s)return;
    s.style.opacity="0";
    s.style.pointerEvents="none";
    setTimeout(function(){s.remove()},400);
  },1000);
});