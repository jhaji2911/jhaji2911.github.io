import Assets from './assets';
import type { Education } from '../types';

export const items: Array<Education> = [
	{
		degree: 'Bachelor of Science in Information Technology',
		description: 'Completed BSc IT from Pillai College, Mumbai University with a CGPA of 8.90. Active participation as Tech Secretary of Student Council in 2021.',
		location: 'Mumbai, India',
		logo: Assets.Unknown,
		name: 'Pillai College',
		organization: 'Pillai College of Arts, Commerce and Science (PCACS)',
		period: { from: new Date(2018, 6, 1), to: new Date(2021, 5, 1) },
		shortDescription: 'BSc IT with 8.90 CGPA',
		slug: 'bsc-it-pillai',
		subjects: [
			'C Programming',
			'Data Structures & Algorithms',
			'Python',
			'C++',
			'Java',
			'JavaScript',
			'Database Management',
			'Web Development',
			'Embedded Systems',
			'Software Engineering'
		]
	},
];

export const title = 'Education';
