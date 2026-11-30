import type { Category, Project } from './types';
export const categories: Category[] = [
 {id:'c1',name:'Films',slug:'films',sort_order:1,is_visible:true,description:'Feature films and cinematic storytelling'},
 {id:'c2',name:'Series',slug:'series',sort_order:2,is_visible:true,description:'Long-form and episodic storytelling'},
 {id:'c3',name:'Commercials',slug:'commercials',sort_order:3,is_visible:true,description:'Brand films and campaigns'},
 {id:'c4',name:'Post Production',slug:'post-production',sort_order:4,is_visible:true,description:'Craft, finishing and visual effects'},
 {id:'c5',name:'AI Experiments',slug:'ai-experiments',sort_order:5,is_visible:true,description:'New creative technologies and visual experiments'}
];
export const demoProjects: Project[] = [
 {id:'p1',title:'Selected Showreel',slug:'selected-showreel',category_id:'c3',category:categories[2],year:2026,short_description:'A selection of moving images, ideas and collaborations.',description:'A curated selection. Replace this sample with your approved showreel and project details.',role:'Producer / Creative',thumbnail_url:'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1200',hero_media_url:'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1800',hero_media_type:'image',featured:true,status:'published',sort_order:1},
 {id:'p2',title:'Worlds in Motion',slug:'worlds-in-motion',category_id:'c1',category:categories[0],year:2025,short_description:'A cinematic study in atmosphere and scale.',description:'Demo content — replace with a real project description.',role:'Post Production',thumbnail_url:'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=1200',hero_media_url:'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=1800',hero_media_type:'image',featured:true,status:'published',sort_order:2},
 {id:'p3',title:'The Art of Detail',slug:'the-art-of-detail',category_id:'c4',category:categories[3],year:2026,short_description:'The invisible craft behind the final frame.',description:'Demo content — replace with a real project description.',role:'Post Production',thumbnail_url:'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1200',hero_media_url:'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1800',hero_media_type:'image',featured:false,status:'published',sort_order:3}
];
