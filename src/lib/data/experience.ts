import Assets from './assets';
import { getSkills } from './skills';
import { ContractType, type Experience } from '../types';

export const items: Array<Experience> = [
	{
		slug: 'avegen-health-senior',
		company: 'Avegen Health',
		description: 'Pioneering AI-driven development workflows and architecting scalable hybrid mobile platforms. Leading the HealthMachine platform maintenance while mentoring junior developers and establishing code quality standards through rigorous PR reviews.',
		contract: ContractType.FullTime,
		type: 'Software Development',
		location: 'Pune, India',
		period: { from: new Date('01/01/2025') },
		skills: getSkills('reactjs', 'react-native', 'nodejs', 'ts', 'rust'),
		name: 'Senior Software Engineer',
		color: 'red',
		links: [{
			to: 'https://avegenhealth.com/',
			label: 'Avegen Health',
			newTab: true,
		}],
		logo: Assets.Unknown,
		shortDescription: 'AI-driven development and platform architecture for healthcare innovation'
	},
	{
		slug: 'bluebenz-fullstack',
		company: 'Bluebenz Digitization',
		description: 'Architected enterprise solutions across Fintech, IoT, and E-learning sectors. Built AI-powered resume analyzer using Local LLMs and LangChain, designed data processing platforms for Logitech handling large-scale visualizations, developed secure Fintech applications with end-to-end encryption, and created Learning Management Systems for Bentley Systems with AI/ML integration research.',
		contract: ContractType.FullTime,
		type: 'Software Development',
		location: 'Pune, India',
		period: { from: new Date('05/01/2021'), to: new Date('12/31/2024') },
		skills: getSkills('reactjs', 'ts', 'react-native', 'vue', 'nodejs'),
		name: 'Full Stack Developer',
		color: 'blue',
		links: [{
			to: 'https://bluebenz.com/',
			label: 'Bluebenz',
			newTab: true,
		}],
		logo: Assets.bluebenz,
		shortDescription: 'Full-stack engineering across Fintech, Healthcare, IoT, and E-learning platforms'
	},
	{
		slug: 'open-source-developer',
		company: 'Self-employed',
		description: 'Contributing to open source projects, building tools, and participating in the developer community. Creating solutions with modern technologies including Rust, Svelte, and TypeScript.',
		contract: ContractType.SelfEmployed,
		type: 'Software Development',
		location: 'Remote',
		period: { from: new Date('10/01/2020') },
		skills: getSkills('ts','svelte', 'rust' ,'nodejs', 'reactjs'),
		name: 'Open Source Developer',
		color: 'green',
		links: [{
				to: 'https://github.com/jhaji2911',
				label: 'GitHub Profile',
				newTab: true,
			}],
		logo: Assets.Unknown,
		shortDescription: 'Open source contributions and community-driven development'
	},
];

export const title = 'Experience';
