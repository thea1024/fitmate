'use client';
import {createContext,useContext} from 'react';
import type {PetType} from '@/lib/pets';
export const PetContext=createContext<{type:PetType;name:string}>({type:'bunny',name:'糯米兔'});
export const usePet=()=>useContext(PetContext);
