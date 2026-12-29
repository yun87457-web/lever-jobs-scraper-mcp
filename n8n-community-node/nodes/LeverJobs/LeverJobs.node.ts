import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const RAPIDAPI_HOST = 'lever-jobs-scraper-global-61k-us-eu-careers-api.p.rapidapi.com';
const BASE_URL = `https://${RAPIDAPI_HOST}`;

function parseList(value: unknown): string[] {
	if (typeof value !== 'string') return [];
	return value
		.split(',')
		.map((item) => item.trim())
		.filter((item) => item.length > 0);
}

function formatErrorMessage(error: unknown): string {
	const err = error as { httpCode?: number | string; message?: string };
	const code = Number(err?.httpCode);
	if (code === 401 || code === 403) {
		return 'Authentication failed. Check your RapidAPI key and active subscription to Lever Jobs & Hiring Signals (RoleSignal).';
	}
	if (code === 429) {
		return 'Rate limit or monthly quota reached on RapidAPI. Wait briefly or upgrade your plan.';
	}
	return err?.message || 'Lever Jobs & Hiring Signals (RoleSignal) request failed';
}

export class LeverJobs implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Lever Jobs & Hiring Signals (RoleSignal)',
		name: 'leverJobs',
		icon: { light: 'file:leverjobs.svg', dark: 'file:leverjobs.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
		description: 'Search Lever US/EU job boards, teams, departments, locations, and hiring signals',
		defaults: {
			name: 'Lever Jobs & Hiring Signals (RoleSignal)',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: 'leverJobsApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Board',
						value: 'board',
					},
					{
						name: 'Job',
						value: 'job',
					},
				],
				default: 'job',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['board'] } },
				options: [
					{
						name: 'Detect Company Board',
						value: 'detect',
						action: 'Detect lever company board',
						description: 'Resolve a company domain or name to its lever board slug',
					},
					{
						name: 'Get Departments',
						value: 'departments',
						action: 'Get lever departments',
						description: 'List departments on a Lever board',
					},
					{
						name: 'Get Locations',
						value: 'locations',
						action: 'Get lever locations',
						description: 'List locations on a Lever board',
					},
					{
						name: 'Get Teams',
						value: 'teams',
						action: 'Get lever teams',
						description: 'List teams on a Lever board',
					},
				],
				default: 'detect',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['job'] } },
				options: [
					{
						name: 'Screen Companies',
						value: 'screen',
						action: 'Screen lever companies',
						description: 'Batch summarize open roles across up to 10 lever companies',
					},
					{
						name: 'Search',
						value: 'jobs',
						action: 'Search lever open jobs',
						description: 'Fetch normalized lever jobs with salary, remote, and tech filters',
					},
				],
				default: 'jobs',
			},
			{
				displayName: 'Company',
				name: 'company',
				type: 'string',
				default: 'palantir.com',
				required: true,
				description: 'Company domain, name, or board slug',
				displayOptions: { show: { resource: ['board'] } },
			},
			{
				displayName: 'Companies',
				name: 'companies',
				type: 'string',
				default: 'palantir.com',
				required: true,
				description: 'Comma-separated company domains, names, or board slugs',
				displayOptions: { show: { resource: ['job'], operation: ['screen'] } },
			},
			{
				displayName: 'Additional Fields',
				name: 'jobsOptions',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['job'], operation: ['jobs'] } },
				options: [
					{
						displayName: 'Companies',
						name: 'companies',
						type: 'string',
						default: 'palantir.com',
						description: 'Comma-separated company domains, names, or board slugs',
					},
					{
						displayName: 'Keywords',
						name: 'keywords',
						type: 'string',
						default: '',
						description: 'Optional keyword query across titles and descriptions',
					},
					{
						displayName: 'Max Items',
						name: 'maxItems',
						type: 'number',
						default: 10,
						typeOptions: { minValue: 1, maxValue: 100 },
						description: 'Maximum number of jobs to return',
					},
					{
						displayName: 'Min Salary USD',
						name: 'minSalaryUsd',
						type: 'number',
						default: 0,
						description: 'Minimum annual salary filter in USD',
					},
					{
						displayName: 'Remote Only',
						name: 'remoteOnly',
						type: 'boolean',
						default: false,
						description: 'Whether to return only remote jobs',
					},
					{
						displayName: 'Search All Companies',
						name: 'searchAllCompanies',
						type: 'boolean',
						default: false,
						description: 'Whether to search across all indexed lever boards',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				let options: IHttpRequestOptions;

				switch (operation) {
					case 'detect': {
						const company = (this.getNodeParameter('company', i) as string).trim();
						options = { method: 'GET', url: `${BASE_URL}/detect`, qs: { company }, headers: { 'x-rapidapi-host': RAPIDAPI_HOST }, json: true };
						break;
					}
					case 'jobs': {
						const opts = this.getNodeParameter('jobsOptions', i, {}) as IDataObject;
						const body: IDataObject = {
							maxItems: Number(opts.maxItems ?? 10),
							remoteOnly: opts.remoteOnly ?? false,
							searchAllCompanies: opts.searchAllCompanies ?? false,
						};
						const companies = parseList(opts.companies);
						if (companies.length > 0 && !body.searchAllCompanies) body.companies = companies;
						if (typeof opts.keywords === 'string' && opts.keywords.trim()) body.keywords = opts.keywords.trim();
						if (Number(opts.minSalaryUsd ?? 0) > 0) body.minSalaryUsd = Number(opts.minSalaryUsd);
						options = { method: 'POST', url: `${BASE_URL}/jobs`, body, headers: { 'x-rapidapi-host': RAPIDAPI_HOST, 'Content-Type': 'application/json' }, json: true };
						break;
					}
					case 'screen': {
						const companies = parseList(this.getNodeParameter('companies', i) as string);
						options = { method: 'POST', url: `${BASE_URL}/screen`, body: { companies }, headers: { 'x-rapidapi-host': RAPIDAPI_HOST, 'Content-Type': 'application/json' }, json: true };
						break;
					}
					case 'departments': {
						const company = (this.getNodeParameter('company', i) as string).trim();
						options = { method: 'GET', url: `${BASE_URL}/departments`, qs: { company }, headers: { 'x-rapidapi-host': RAPIDAPI_HOST }, json: true };
						break;
					}
					case 'locations': {
						const company = (this.getNodeParameter('company', i) as string).trim();
						options = { method: 'GET', url: `${BASE_URL}/locations`, qs: { company }, headers: { 'x-rapidapi-host': RAPIDAPI_HOST }, json: true };
						break;
					}
					case 'teams': {
						const company = (this.getNodeParameter('company', i) as string).trim();
						options = { method: 'GET', url: `${BASE_URL}/teams`, qs: { company }, headers: { 'x-rapidapi-host': RAPIDAPI_HOST }, json: true };
						break;
					}
					default:
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, { itemIndex: i });
				}

				const response = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					'leverJobsApi',
					options,
				)) as IDataObject | IDataObject[];

				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(response),
					{ itemData: { item: i } },
				);
				returnData.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: formatErrorMessage(error) }, pairedItem: { item: i } });
					continue;
				}
				throw new NodeOperationError(this.getNode(), formatErrorMessage(error), { itemIndex: i });
			}
		}

		return [returnData];
	}
}
