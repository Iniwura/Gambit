import test from 'node:test';
import assert from 'node:assert/strict';
import {Interface,keccak256} from 'ethers';
import {exactCreationRequest} from './create-invitation.mjs';
const from='0x'+'1'.repeat(40),defender='0x'+'2'.repeat(40),to='0x5F9e0030233370a913780EC9CCb58183C4672c13',data=new Interface(['function createMatch(address)']).encodeFunctionData('createMatch',[defender]);const intent={id:'review',actor:from,defender,calldataHash:keccak256(data),fee:{gasLimit:'100000',maxFeePerGasWei:'1000000',maxPriorityFeePerGasWei:'10',maximumTotalFeeWei:'100000000000'}};const proposal={intentId:'review',signed:false,sent:false,chainId:11155111,from,to,data,value:0n,gasLimit:100000n,maxFeePerGas:1000000n,maxPriorityFeePerGas:10n};
test('exact zero-value invitation only',()=>{assert.equal(exactCreationRequest(intent,proposal).value,'0x0');for(const changed of [{value:1n},{chainId:1},{maxFeePerGas:1000001n},{data:'0x'},{from:defender},{signed:true}])assert.throws(()=>exactCreationRequest(intent,{...proposal,...changed}));assert.throws(()=>exactCreationRequest({...intent,defender:from},proposal));});
