import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
	Icon,
} from 'n8n-workflow';

const RAPIDAPI_HOST = 'lever-jobs-scraper-global-61k-us-eu-careers-api.p.rapidapi.com';

export class LeverJobsApi implements ICredentialType {
	name = 'leverJobsApi';

	displayName = 'Lever Jobs & Hiring Signals (RoleSignal) API';

	icon: Icon = { light: 'file:leverjobs.svg', dark: 'file:leverjobs.dark.svg' };

	documentationUrl = 'https://rapidapi.com/HYunLe/api/lever-jobs-scraper-global-61k-us-eu-careers-api';

	properties: INodeProperties[] = [
		{
			displayName: 'RapidAPI Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Your RapidAPI key subscribed to Lever Jobs & Hiring Signals (RoleSignal). The free plan includes monthly trial calls.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'x-rapidapi-key': '={{$credentials.apiKey}}',
				'x-rapidapi-host': RAPIDAPI_HOST,
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: `https://${RAPIDAPI_HOST}`,
			url: '/detect',
			method: 'GET',
			qs: {
				company: 'palantir.com',
			},
		},
	};
}
