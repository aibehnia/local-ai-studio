import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateOptions,MODELS} from '../src/config.js';
const o={prompt:' dragon ',model:'bonsai',size:'512x512',steps:'4',seed:'42'};
test('valid generation settings',()=>assert.deepEqual(validateOptions(o),{prompt:'dragon',model:'bonsai',width:512,height:512,num_inference_steps:4,seed:42}));
test('seed 0 supported',()=>assert.equal(validateOptions({...o,seed:'0'}).seed,0));
test('random seed fits unsigned 32 bit',()=>assert.ok(validateOptions({...o,seed:''}).seed<=4294967295));
test('invalid input rejected',()=>{for(const patch of [{prompt:' '},{model:'invalid'},{size:'999x999'},{steps:'0'},{steps:'4.1'},{seed:'-1'},{seed:'4294967296'}])assert.throws(()=>validateOptions({...o,...patch}));});
test('model licenses visible',()=>{assert.equal(MODELS.bonsai.license,'Apache-2.0');assert.match(MODELS.dreamlite.license,/NC/);});
