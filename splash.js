window.addEventListener("load",function(){
  setTimeout(function(){
    var s=document.getElementById("splash");
    if(!s)return;
    s.className="hide";
    setTimeout(function(){s.remove()},400);
  },1000);
});