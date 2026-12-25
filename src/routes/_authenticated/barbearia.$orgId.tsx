import {createFileRoute} from '@tanstack/react-router';
import {ServiceAccess} from '@/components/ServiceAccess';
import {Barbershop} from '@/components/barbershop/Barbershop';
export const Route=createFileRoute('/_authenticated/barbearia/$orgId')({staticData:{sitemap:false},head:()=>({meta:[{title:'Barbearia — Contiva'},{name:'description',content:'Agenda, clientes e atendimentos da sua barbearia.'},{property:'og:title',content:'Barbearia — Contiva'},{property:'og:description',content:'Seu espaço de gestão da barbearia.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'},{name:'robots',content:'noindex'}]}),component:Page});
function Page(){const {orgId}=Route.useParams();return <ServiceAccess org={orgId} service="barbershop"><Barbershop key={orgId} org={orgId}/></ServiceAccess>}
