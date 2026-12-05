'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createPoliceStationsHandler}=require('../admin-role-management.cjs');

async function request({role={role:'admin',status:'active'},body={name:'  Synthetic   Station  '},token='test',method='POST'}={}) {
  const created=[];
  const handler=createPoliceStationsHandler({
    verifyIdToken:async()=>({uid:'actor'}), getRole:async()=>role,
    listStations:async()=>[],
    createStation:async name=>{created.push(name);return {id:'station-id',data:()=>({name})};}
  });
  const res={statusCode:200,set(){return this;},status(code){this.statusCode=code;return this;},json(data){this.body=data;return this;},end(){return this;}};
  await handler({method,headers:token?{authorization:`Bearer ${token}`}:{},body},res);
  return {res,created};
}
test('active admin creates a normalized station',async()=>{const {res,created}=await request();assert.equal(res.statusCode,201);assert.deepEqual(created,['Synthetic Station']);assert.equal(res.body.station.id,'station-id');});
test('anonymous and operator requests cannot create stations',async()=>{for(const options of [{token:null},{role:{role:'operator',status:'active',policeStationId:'s'}}]){const {res,created}=await request(options);assert.ok([401,403].includes(res.statusCode));assert.equal(created.length,0);}});
test('invalid station names and extra fields are rejected',async()=>{for(const body of [{name:' '},{name:'x'.repeat(121)},{name:'Valid',extra:true}]){const {res,created}=await request({body});assert.equal(res.statusCode,400);assert.equal(created.length,0);}});
test('station listing denies unauthenticated and non-admin users',async()=>{for(const options of [{method:'GET',token:null},{method:'GET',role:{role:'operator',status:'active',policeStationId:'s'}}]){const {res}=await request(options);assert.ok([401,403].includes(res.statusCode));}});
