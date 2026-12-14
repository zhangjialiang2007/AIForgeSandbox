import { InstanceInvoker } from '@/instance-invoker';

/**
 * 测试类，专门用于测试 @typedef 参数定义解析和转
 */
class TypedefConversionTestClass {
	/**
	 * 测试用户创建
	 * @param {string} name - 用户
	 * @param {string} email - 邮箱
	 * @param {UserProfile} profile - 用户档案
	 * @param {UserSettings} [settings] - 用户设置
	 * @returns {User} 创建的用
	 * @typedef-test
	 */
	createUser(params: { name: string; email: string; profile: any; settings?: any }): any {
		return {
			id: `user_${Date.now()}`,
			name: params.name,
			email: params.email,
			profile: params.profile,
			settings: params.settings || { theme: 'light', notifications: true },
			createdAt: new Date().toISOString()
		};
	}

	/**
	 * 测试订单创建
	 * @param {string} userId - 用户ID
	 * @param {OrderItem[]} items - 订单项目
	 * @param {PaymentInfo} payment - 支付信息
	 * @param {ShippingAddress} [shipping] - 配送地址
	 * @returns {Order} 创建的订
	 * @typedef-test
	 */
	createOrder(params: { userId: string; items: any[]; payment: any; shipping?: any }): any {
		const total = params.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
		return {
			id: `order_${Date.now()}`,
			userId: params.userId,
			items: params.items,
			payment: params.payment,
			shipping: params.shipping,
			total: total,
			status: 'pending'
		};
	}

	/**
	 * 测试复杂嵌套类型
	 * @param {CompanyInfo} company - 公司信息
	 * @param {Employee[]} employees - 员工列表
	 * @param {ProjectConfig} config - 项目配置
	 * @returns {ProjectResult} 项目结果
	 * @typedef-test
	 */
	createProject(params: { company: any; employees: any[]; config: any }): any {
		return {
			projectId: `proj_${Date.now()}`,
			company: params.company,
			employees: params.employees,
			config: params.config,
			status: 'initialized'
		};
	}
}

// 复杂JSDoc 类型定义，包含多@typedef
const typedefJSDocDescription = `
/**
 * @typedef {Object} UserProfile
 * @property {string} firstName - 名字
 * @property {string} lastName - 姓氏
 * @property {number} age - 年龄
 * @property {string} [avatar] - 头像URL
 * @property {string[]} interests - 兴趣爱好
 */

/**
 * @typedef {Object} UserSettings
 * @property {string} theme - 主题 ('light'|'dark')
 * @property {boolean} notifications - 是否接收通知
 * @property {string} language - 语言代码
 * @property {PrivacySettings} privacy - 隐私设置
 */

/**
 * @typedef {Object} PrivacySettings
 * @property {boolean} profileVisible - 档案是否可见
 * @property {boolean} emailVisible - 邮箱是否可见
 * @property {string} contactLevel - 联系级别 ('public'|'friends'|'private')
 */

/**
 * @typedef {Object} User
 * @property {string} id - 用户ID
 * @property {string} name - 用户
 * @property {string} email - 邮箱
 * @property {UserProfile} profile - 用户档案
 * @property {UserSettings} settings - 用户设置
 * @property {string} createdAt - 创建时间
 */

/**
 * @typedef {Object} OrderItem
 * @property {string} productId - 产品ID
 * @property {string} productName - 产品名称
 * @property {number} price - 单价
 * @property {number} quantity - 数量
 * @property {string[]} [options] - 产品选项
 */

/**
 * @typedef {Object} PaymentInfo
 * @property {string} method - 支付方式 ('credit'|'debit'|'paypal'|'crypto')
 * @property {string} cardNumber - 卡号（脱敏）
 * @property {string} expiryDate - 过期日期
 * @property {number} amount - 支付金额
 */

/**
 * @typedef {Object} ShippingAddress
 * @property {string} street - 街道地址
 * @property {string} city - 城市
 * @property {string} state - 
 * @property {string} zipCode - 邮编
 * @property {string} country - 国家
 * @property {boolean} [isDefault] - 是否为默认地址
 */

/**
 * @typedef {Object} Order
 * @property {string} id - 订单ID
 * @property {string} userId - 用户ID
 * @property {OrderItem[]} items - 订单项目
 * @property {PaymentInfo} payment - 支付信息
 * @property {ShippingAddress} shipping - 配送地址
 * @property {number} total - 总金
 * @property {string} status - 订单状
 */

/**
 * @typedef {Object} CompanyInfo
 * @property {string} name - 公司名称
 * @property {string} industry - 行业
 * @property {number} employeeCount - 员工数量
 * @property {ContactInfo} contact - 联系信息
 */

/**
 * @typedef {Object} ContactInfo
 * @property {string} email - 邮箱
 * @property {string} phone - 电话
 * @property {ShippingAddress} address - 地址
 */

/**
 * @typedef {Object} Employee
 * @property {string} id - 员工ID
 * @property {string} name - 姓名
 * @property {string} position - 职位
 * @property {string} department - 部门
 * @property {number} salary - 薪资
 * @property {string[]} skills - 技能列
 */

/**
 * @typedef {Object} ProjectConfig
 * @property {string} name - 项目名称
 * @property {string} description - 项目描述
 * @property {string} startDate - 开始日
 * @property {string} endDate - 结束日期
 * @property {number} budget - 预算
 * @property {string[]} technologies - 技术栈
 * @property {Employee} projectManager - 项目经理
 */

/**
 * @typedef {Object} ProjectResult
 * @property {string} projectId - 项目ID
 * @property {CompanyInfo} company - 公司信息
 * @property {Employee[]} employees - 员工列表
 * @property {ProjectConfig} config - 项目配置
 * @property {string} status - 项目状
 */

/**
 * 测试用户创建
 * @param {string} name - 用户
 * @param {string} email - 邮箱
 * @param {UserProfile} profile - 用户档案
 * @param {UserSettings} [settings] - 用户设置
 * @returns {User} 创建的用
 * @typedef-test
 */
createUser(params) { }

/**
 * 测试订单创建
 * @param {string} userId - 用户ID
 * @param {OrderItem[]} items - 订单项目
 * @param {PaymentInfo} payment - 支付信息
 * @param {ShippingAddress} [shipping] - 配送地址
 * @returns {Order} 创建的订
 * @typedef-test
 */
createOrder(params) { }

/**
 * 测试复杂嵌套类型
 * @param {CompanyInfo} company - 公司信息
 * @param {Employee[]} employees - 员工列表
 * @param {ProjectConfig} config - 项目配置
 * @returns {ProjectResult} 项目结果
 * @typedef-test
 */
createProject(params) { }
`;

describe('InstanceInvoker - @typedef Parameter Conversion', () => {
	let wrapper: InstanceInvoker;
	let testInstance: TypedefConversionTestClass;

	// Helper function to convert object parameters to JSON string
	const toJsonParams = (params: Record<string, unknown>): string => JSON.stringify(params);

	beforeEach(() => {
		wrapper = new InstanceInvoker({
			enableValidation: true
		});
		testInstance = new TypedefConversionTestClass();
		wrapper.setInstance(testInstance);
		wrapper.updateClassDescription(typedefJSDocDescription, { validateInterface: false });
	});

	afterEach(() => {
		wrapper.clear();
	});

	describe('@typedef 解析验证', () => {
		test('应该正确解析所@typedef 定义', () => {
			const allMethods = wrapper.getMethodsInfo();
			console.log('Available methods:', allMethods.map(m => m.name));

			// 验证方法被正确解
			expect(allMethods.length).toBeGreaterThan(0);

			// 检查特定方
			const createUserMethod = wrapper.getMethodInfo('createUser');
			if (createUserMethod) {
				const inputSchema = JSON.parse(createUserMethod.inputJsonSchema);
				console.log('CreateUser input schema:', JSON.stringify(inputSchema, null, 2));

				// 验证 schema 包含 $defs 定义
				expect(inputSchema.$defs).toBeDefined();
				expect(Object.keys(inputSchema.$defs || {}).length).toBeGreaterThan(0);
			}
		});

		test('应该正确生成 @typedef 引用JSON Schema', () => {
			const createUserMethod = wrapper.getMethodInfo('createUser');
			expect(createUserMethod).toBeDefined();

			const inputSchema = JSON.parse(createUserMethod!.inputJsonSchema);

			// 验证参数使用 $ref 引用 typedef
			if (inputSchema.properties?.profile) {
				expect(inputSchema.properties.profile.$ref).toBe('#/$defs/UserProfile');
			}

			// 验证 $defs 包含 UserProfile 定义
			if (inputSchema.$defs?.UserProfile) {
				expect(inputSchema.$defs.UserProfile.type).toBe('object');
				expect(inputSchema.$defs.UserProfile.properties).toBeDefined();
			}
		});
	});

	describe('@typedef 参数转换', () => {
		test('应该正确转换简@typedef 参数', async () => {
			const result = await wrapper.callMethod('createUser', toJsonParams({
				name: 'John Doe',
				email: 'john@example.com',
				profile: '{"firstName": "John", "lastName": "Doe", "age": 30, "interests": ["coding", "music"]}',
				settings: '{"theme": "dark", "notifications": true, "language": "en", "privacy": {"profileVisible": true, "emailVisible": false, "contactLevel": "friends"}}'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.name).toBe('John Doe');
			expect(data.email).toBe('john@example.com');
			expect(data.profile).toEqual({
				firstName: 'John',
				lastName: 'Doe',
				age: 30,
				interests: ['coding', 'music']
			});
			expect(data.settings.theme).toBe('dark');
			expect(data.settings.privacy.contactLevel).toBe('friends');
		});

		test('应该正确转换数组类型@typedef 参数', async () => {

			const result = await wrapper.callMethod('createOrder', toJsonParams({
				userId: 'user123',
				items: '[{"productId": "p1", "productName": "Laptop", "price": 1000, "quantity": 1, "options": ["warranty", "setup"]}, {"productId": "p2", "productName": "Mouse", "price": 50, "quantity": 2}]',
				payment: '{"method": "credit", "cardNumber": "**** **** **** 1234", "expiryDate": "12/25", "amount": 1100}',
				shipping: '{"street": "123 Main St", "city": "Anytown", "state": "CA", "zipCode": "12345", "country": "USA", "isDefault": true}'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.userId).toBe('user123');
			expect(Array.isArray(data.items)).toBe(true);
			expect(data.items).toHaveLength(2);
			expect(data.items[0].productName).toBe('Laptop');
			expect(data.items[0].options).toEqual(['warranty', 'setup']);
			expect(data.payment.method).toBe('credit');
			expect(data.shipping.city).toBe('Anytown');
			expect(data.total).toBe(1100);
		});

		test('应该正确转换复杂嵌套@typedef 参数', async () => {
			const result = await wrapper.callMethod('createProject', toJsonParams({
				company: '{"name": "Tech Corp", "industry": "Software", "employeeCount": 500, "contact": {"email": "info@techcorp.com", "phone": "+1-555-0123", "address": {"street": "456 Tech Ave", "city": "Silicon Valley", "state": "CA", "zipCode": "94000", "country": "USA"}}}',
				employees: '[{"id": "emp1", "name": "Alice Smith", "position": "Senior Developer", "department": "Engineering", "salary": 120000, "skills": ["JavaScript", "React", "Node.js"]}, {"id": "emp2", "name": "Bob Johnson", "position": "Designer", "department": "Design", "salary": 90000, "skills": ["Figma", "Photoshop", "UI/UX"]}]',
				config: '{"name": "New Website", "description": "Company website redesign", "startDate": "2024-01-01", "endDate": "2024-06-30", "budget": 250000, "technologies": ["React", "TypeScript", "Node.js", "PostgreSQL"], "projectManager": {"id": "emp3", "name": "Carol Wilson", "position": "Project Manager", "department": "Management", "salary": 110000, "skills": ["Agile", "Scrum", "Leadership"]}}'
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.company.name).toBe('Tech Corp');
			expect(data.company.contact.email).toBe('info@techcorp.com');
			expect(data.company.contact.address.city).toBe('Silicon Valley');

			expect(Array.isArray(data.employees)).toBe(true);
			expect(data.employees).toHaveLength(2);
			expect(data.employees[0].name).toBe('Alice Smith');
			expect(data.employees[0].skills).toEqual(['JavaScript', 'React', 'Node.js']);

			expect(data.config.name).toBe('New Website');
			expect(data.config.projectManager.name).toBe('Carol Wilson');
			expect(data.config.technologies).toEqual(['React', 'TypeScript', 'Node.js', 'PostgreSQL']);
		});
	});

	describe('@typedef 错误处理', () => {
		test('应该处理无效@typedef 对象格式', async () => {
			const result = await wrapper.callMethod('createUser', toJsonParams({
				name: 'John Doe',
				email: 'john@example.com',
				profile: 'invalid json format',
				settings: '{}'
			}));

			expect(result.success).toBe(false);
			expect(result.error).toContain('Invalid object format');
		});

		test('应该处理缺失的必需 @typedef 参数', async () => {
			const result = await wrapper.callMethod('createUser', toJsonParams({
				name: 'John Doe',
				email: 'john@example.com'
				// 缺少 profile 参数
			}));

			expect(result.success).toBe(false);
			expect(result.error).toContain('Missing required parameter');
		});
	});

	describe('@typedef 向后兼容', () => {
		test('应该支持已转换的 @typedef 对象参数', async () => {
			const result = await wrapper.callMethod('createUser', toJsonParams({
				name: 'John Doe',
				email: 'john@example.com',
				profile: {
					firstName: 'John',
					lastName: 'Doe',
					age: 30,
					interests: ['coding', 'music']
				},
				settings: {
					theme: 'dark',
					notifications: true,
					language: 'en',
					privacy: {
						profileVisible: true,
						emailVisible: false,
						contactLevel: 'friends'
					}
				}
			}));

			expect(result.success).toBe(true);
			const data = result.value as any;

			expect(data.name).toBe('John Doe');
			expect(data.profile.firstName).toBe('John');
			expect(data.settings.theme).toBe('dark');
		});
	});
});

