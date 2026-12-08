import https from 'node:https';
import http from 'node:http';
import {readFileSync} from 'node:fs';
https.createServer({key:readFileSync('/tmp/dishwisher-test.key'),cert:readFileSync('/tmp/dishwisher-test.crt')},(req,res)=>{
 const upstream=http.request({hostname:'127.0.0.1',port:3000,path:req.url,method:req.method,headers:{...req.headers,'x-forwarded-proto':'https','x-forwarded-host':req.headers.host}},reply=>{
  res.writeHead(reply.statusCode,reply.headers);reply.pipe(res);
 });
 upstream.on('error',()=>{res.writeHead(502);res.end('Test upstream unavailable');});
 req.pipe(upstream);
}).listen(3443);
