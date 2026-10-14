import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateItems,deliveryFee} from './commerce.mjs';
test('prices come from the catalogue, not customer supplied prices',()=>{assert.equal(calculateItems([{id:'mr-v',quantity:2,price:1},{id:'eva',quantity:1}]).subtotal,7200)});
test('unpriced products, duplicate lines and invalid quantities cannot be purchased',()=>{for(const items of [[{id:'pulpy-small',quantity:1}],[{id:'mr-v',quantity:-1}],[{id:'eva',quantity:1.5}],[{id:'eva',quantity:1000}],[{id:'eva',quantity:1},{id:'eva',quantity:1}],[]])assert.throws(()=>calculateItems(items))});
test('delivery follows the approved NGN 500 per driving kilometre rate with no base fee',()=>{assert.equal(deliveryFee(12400,0,500,30),6200);assert.equal(deliveryFee(0,0,500,30),0);assert.equal(deliveryFee(2500,0,500,30),1250)});
test('outside service area and invalid configuration require a quote',()=>{assert.throws(()=>deliveryFee(31000,1000,150,30));assert.throws(()=>deliveryFee(2000,-1,150,30));assert.throws(()=>deliveryFee(NaN,1000,150,30))});
