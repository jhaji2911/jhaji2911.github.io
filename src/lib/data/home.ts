import { Platform } from '$lib/types';
import { getSkills } from './skills';

export const title = 'Home';

export const name = 'Nishant';

export const lastName = 'Jha';

// Senior Software Engineer with AI specialization
export const description = `Senior Software Engineer with 5 years architecting high-performance web and mobile solutions. Specialized in integrating AI into enterprise workflows through Agentic development and Local LLMs. Expert in Full Stack development with React, Node.js, and Rust, delivering scalable systems for Fintech, Healthcare, and IoT. Like Chihiro navigating the bathhouse, I transform complex challenges into elegant solutions.`;

export const links: Array<{ platform: Platform; link: string }> = [
	{ platform: Platform.GitHub, link: 'https://github.com/jhaji2911' },
	{
		platform: Platform.Linkedin,
		link: 'https://www.linkedin.com/in/nishant-jha-29112000/'
	},
	{
		platform: Platform.X,
		link: 'https://x.com/nonishantjha/'
	},
	{
		platform: Platform.StackOverflow,
		link: 'https://stackoverflow.com/users/14529843/nishant-jha'
	},
	{
		platform: Platform.Email,
		link: 'jhanishant2000@gmail.com'
	},
	{
		platform: Platform.Youtube,
		link: 'https://www.youtube.com/channel/UCrEfVEpnuhHJWDC2_54jDNg'
	},
];

export const skills = getSkills('js', 'nodejs', 'reactjs','vue', 'sass', 'ts', 'rust', 'svelte','react-native');
