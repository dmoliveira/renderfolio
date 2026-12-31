// Count connected components of a binary mask, including which reach the image border.
export function components(mask,width,height,connectivity=4){
 if(mask.length!==width*height || ![4,8].includes(connectivity))throw Error('Invalid mask');
 const seen=new Uint8Array(mask.length),q=new Int32Array(mask.length);let count=0,boundary=0,largest=0;
 for(let start=0;start<mask.length;start++){
  if(!mask[start]||seen[start])continue;count++;let head=0,tail=0,touches=false;seen[start]=1;q[tail++]=start;
  while(head<tail){const i=q[head++],x=i%width,y=Math.floor(i/width);if(x===0||y===0||x===width-1||y===height-1)touches=true;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if(!dx&&!dy||connectivity===4&&dx&&dy)continue;const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=width||ny>=height)continue;const ni=ny*width+nx;if(mask[ni]&&!seen[ni]){seen[ni]=1;q[tail++]=ni}
   }
  }
  if(touches)boundary++;largest=Math.max(largest,tail);
 }
 return {count,boundary,enclosed:count-boundary,largestPixels:largest};
}
