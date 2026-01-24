import Assets from './assets';
import { getSkills } from './skills';
import type { Project } from '../types';

export const items: Array<Project> = [
	{
		slug: 'ai-resume-analyzer',
		color: '#5e95e3',
		description: `Architected a proof of concept using Local LLMs and LangChain in Node.js to execute custom NLP tasks without incurring external API costs. Designed the complete backend schema and APIs to persist generated data, orchestrating the application architecture from scratch. Implemented efficient data processing pipelines and created intuitive interfaces for resume analysis and insights extraction.`,
		shortDescription: `AI-powered resume analysis using Local LLMs and LangChain for cost-effective NLP tasks`,
		links: [{ to: 'https://github.com/jhaji2911/AI-resume-analyzer', label: 'GitHub' }],
		logo: Assets.NodeJs,
		name: 'AI Resume Analyzer',
		period: {
			from: new Date(2024, 0),
		},
		skills: getSkills('nodejs', 'ts', 'reactjs'),
		type: 'AI/ML Application',
		screenshots: []
	},
	{
		slug: 'logitech-data-platform',
		color: '#2ecc71',
		description: `Designed advanced user interfaces capable of processing and visualizing large data volumes for Logitech's IoT ecosystem. Implemented robust caching strategies to ensure system scalability and streamlined processes through direct stakeholder consultation. Translated complex business requirements into technical solutions with enhanced usability through complete UI and backend revamps.`,
		shortDescription: `Enterprise data processing platform with advanced visualization and caching strategies`,
		links: [],
		logo: Assets.VueJs,
		name: 'Logitech Data Processing Platform',
		period: {
			from: new Date(2023, 0),
			to: new Date(2024, 11)
		},
		skills: getSkills('vue', 'moleculer', 'nodejs'),
		type: 'Enterprise Platform',
		screenshots: []
	},
	{
		slug: 'arthfc-fintech-app',
		color: '#8e44ad',
		description: `Developed a secure Fintech mobile and web application featuring end-to-end encryption for sensitive financial data. Implemented full type-safety in the API layer to seamlessly handle backend changes and created a reusable architecture for ad-hoc client requirements. Built from scratch with React Native and ReactJS, ensuring compliance with financial industry security standards.`,
		shortDescription: `Secure Fintech application with end-to-end encryption and type-safe architecture`,
		links: [],
		logo: Assets.ReactNative,
		name: 'ARTHFC Loan Application',
		period: {
			from: new Date(2023, 0),
			to: new Date(2024, 5)
		},
		skills: getSkills('react-native', 'reactjs', 'ts'),
		type: 'Fintech Application',
		screenshots: []
	},
	{
		slug: 'bentley-lms',
		color: '#3498db',
		description: `Developed a cutting-edge Learning Management System (LMS) for architectural software, enhancing system resilience via multi-instance architecture. Conducted R&D on AI/ML add-ons and provided long-term support for enterprise clients. Created custom components optimized for complex architectural training modules and implemented scalable content delivery mechanisms.`,
		shortDescription: `Enterprise LMS with multi-instance architecture and AI/ML integration research`,
		links: [],
		logo: Assets.Unknown,
		name: 'Bentley Systems LMS',
		period: {
			from: new Date(2021, 0),
			to: new Date(2023, 11)
		},
		skills: getSkills('nextjs', 'reactjs', 'nodejs'),
		type: 'E-Learning Platform',
		screenshots: []
	},
	{
		slug: 'healthmachine-platform',
		color: '#e74c3c',
		description: `Leading the maintenance and feature expansion of the HealthMachine platform built with React, Node.js, and Ruby on Rails. Architecting and maintaining a scalable hybrid mobile platform using React Native, integrating high-performance native modules via Kotlin and Swift. Ensuring high availability and state-of-the-art reliability for healthcare operations while pioneering AI-driven development workflows.`,
		shortDescription: `Healthcare platform with hybrid mobile architecture and AI-driven workflows`,
		links: [{ to: 'https://avegen.com/', label: 'Avegen Health' }],
		logo: Assets.ReactJs,
		name: 'HealthMachine Platform',
		period: {
			from: new Date(2025, 0)
		},
		skills: getSkills('reactjs', 'react-native', 'nodejs', 'rust'),
		type: 'Healthcare Platform',
		screenshots: []
	}
];

export const title = 'Projects';