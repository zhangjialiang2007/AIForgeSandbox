# 完整示例集合

本文档提供了 InstanceInvoker 的完整使用示例，涵盖各种实际应用场景。

## 🚀 基础示例

### 1. 用户管理系统

```javascript
import { InstanceInvoker } from 'ai-forge-core';

// 业务服务类
class UserManagementService {
  constructor() {
    this.users = new Map();
    this.nextId = 1;
  }

  createUser(params) {
    const { name, email, age = 18 } = params;
    const user = {
      id: (this.nextId++).toString(),
      name,
      email,
      age,
      createdAt: new Date().toISOString(),
      status: 'active'
    };
    this.users.set(user.id, user);
    return user;
  }

  getUserById(params) {
    const { id } = params;
    const user = this.users.get(id);
    if (!user) {
      throw new Error(`User with id ${id} not found`);
    }
    return user;
  }

  updateUser(params) {
    const { id, name, email, age } = params;
    const user = this.users.get(id);
    if (!user) {
      throw new Error(`User with id ${id} not found`);
    }
    
    if (name) user.name = name;
    if (email) user.email = email;
    if (age) user.age = age;
    
    return user;
  }

  listUsers(params) {
    const { status, limit = 10, offset = 0 } = params;
    let users = Array.from(this.users.values());
    
    if (status) {
      users = users.filter(user => user.status === status);
    }
    
    return {
      users: users.slice(offset, offset + limit),
      total: users.length,
      limit,
      offset
    };
  }

  async deactivateUser(params) {
    const { id } = params;
    const user = this.users.get(id);
    if (!user) {
      throw new Error(`User with id ${id} not found`);
    }
    
    // 模拟异步操作
    await new Promise(resolve => setTimeout(resolve, 100));
    
    user.status = 'inactive';
    return user;
  }
}

// JSDoc 描述
const userServiceJSDoc = `
/**
 * 创建新用户
 * @param {string} name - 用户名
 * @param {string} email - 邮箱地址
 * @param {number} [age=18] - 年龄（可选，默认18）
 * @returns {Object} 创建的用户对象
 * @public
 * @user-management
 */
createUser(params) { }

/**
 * 根据ID获取用户
 * @param {string} id - 用户ID
 * @returns {Object} 用户对象
 * @public
 * @user-management
 */
getUserById(params) { }

/**
 * 更新用户信息
 * @param {string} id - 用户ID
 * @param {string} [name] - 新用户名
 * @param {string} [email] - 新邮箱
 * @param {number} [age] - 新年龄
 * @returns {Object} 更新后的用户对象
 * @public
 * @user-management
 */
updateUser(params) { }

/**
 * 获取用户列表
 * @param {string} [status] - 用户状态筛选
 * @param {number} [limit=10] - 返回数量限制
 * @param {number} [offset=0] - 偏移量
 * @returns {Object} 用户列表和分页信息
 * @public
 * @user-management
 */
listUsers(params) { }

/**
 * 停用用户
 * @param {string} id - 用户ID
 * @returns {Promise<Object>} 停用后的用户对象
 * @async
 * @public
 * @user-management
 */
deactivateUser(params) { }
`;

// 设置和使用
async function setupUserManagement() {
  const wrapper = new InstanceInvoker({
    enableValidation: true
  });

  const userService = new UserManagementService();
  wrapper.setInstance(userService);
  // 带标签过滤与验证控制的更新
  const updateResult = wrapper.updateClassDescription(userServiceJSDoc, {
    tags: ['public', 'user-management'],
    validateInterface: true,
    throwOnValidationFailure: false
  });
  if (!updateResult.success) {
    console.warn('Interface validation errors:', updateResult.validation.errors);
  }
  if (updateResult.warnings.length > 0) {
    console.warn('Warnings:', updateResult.warnings);
  }

  // 创建用户
  const createResult = wrapper.callMethod('createUser', {
    name: 'Alice Johnson',
    email: 'alice@example.com',
    age: 28
  });

  if (createResult.success) {
    console.log('用户创建成功:', createResult.result);
    
    // 获取用户
    const getResult = wrapper.callMethod('getUserById', {
      id: createResult.result.id
    });
    
    if (getResult.success) {
      console.log('用户信息:', getResult.result);
    }
    
    // 更新用户
    const updateResult = wrapper.callMethod('updateUser', {
      id: createResult.result.id,
      name: 'Alice Smith',
      age: 29
    });
    
    if (updateResult.success) {
      console.log('用户更新成功:', updateResult.result);
    }
    
    // 获取用户列表
    const listResult = wrapper.callMethod('listUsers', {
      status: 'active',
      limit: 5
    });
    
    if (listResult.success) {
      console.log('用户列表:', listResult.result);
    }
    
    // 异步停用用户
    const deactivateResult = await wrapper.callMethodAsync('deactivateUser', {
      id: createResult.result.id
    });
    
    if (deactivateResult.success) {
      console.log('用户停用成功:', deactivateResult.result);
    }
  }
}

setupUserManagement();
```

## 🛒 电商订单处理示例

```javascript
class EcommerceService {
  constructor() {
    this.orders = new Map();
    this.products = new Map();
    this.nextOrderId = 1;
  }

  createOrder(params) {
    const { customerId, items, shippingAddress } = params;
    
    const order = {
      id: (this.nextOrderId++).toString(),
      customerId,
      items: items.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        price: this.products.get(item.productId)?.price || 0
      })),
      shippingAddress,
      status: 'pending',
      total: 0,
      createdAt: new Date().toISOString()
    };
    
    // 计算总价
    order.total = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    this.orders.set(order.id, order);
    return order;
  }

  async processPayment(params) {
    const { orderId, paymentMethod, amount } = params;
    const order = this.orders.get(orderId);
    
    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }
    
    if (order.status !== 'pending') {
      throw new Error(`Order ${orderId} is not in pending status`);
    }
    
    // 模拟支付处理
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    if (amount !== order.total) {
      throw new Error('Payment amount does not match order total');
    }
    
    order.status = 'paid';
    order.paymentMethod = paymentMethod;
    order.paidAt = new Date().toISOString();
    
    return {
      success: true,
      orderId: order.id,
      transactionId: `txn_${Date.now()}`,
      amount: order.total
    };
  }

  getOrderStatus(params) {
    const { orderId } = params;
    const order = this.orders.get(orderId);
    
    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }
    
    return {
      orderId: order.id,
      status: order.status,
      total: order.total,
      createdAt: order.createdAt,
      paidAt: order.paidAt
    };
  }
}

// 使用示例
async function ecommerceExample() {
  const wrapper = new InstanceInvoker({
    enableValidation: true
  });

  const ecommerceService = new EcommerceService();
  wrapper.setInstance(ecommerceService);

  // 创建订单
  const orderResult = wrapper.callMethod('createOrder', {
    customerId: 'customer_123',
    items: [
      { productId: 'product_1', quantity: 2 },
      { productId: 'product_2', quantity: 1 }
    ],
    shippingAddress: {
      street: '123 Main St',
      city: 'New York',
      zipCode: '10001'
    }
  });

  if (orderResult.success) {
    console.log('订单创建成功:', orderResult.result);
    
    // 处理支付
    const paymentResult = await wrapper.callMethodAsync('processPayment', {
      orderId: orderResult.result.id,
      paymentMethod: 'credit_card',
      amount: orderResult.result.total
    });
    
    if (paymentResult.success) {
      console.log('支付处理成功:', paymentResult.result);
      
      // 查询订单状态
      const statusResult = wrapper.callMethod('getOrderStatus', {
        orderId: orderResult.result.id
      });
      
      if (statusResult.success) {
        console.log('订单状态:', statusResult.result);
      }
    }
  }
}
```

## 🏢 服务网关示例

```javascript
class ServiceGateway {
  constructor() {
    this.services = new Map();
    this.routes = new Map();
  }

  registerService(params) {
    const { serviceName, baseUrl, endpoints, healthCheck } = params;
    
    const service = {
      name: serviceName,
      baseUrl,
      endpoints,
      healthCheck,
      status: 'active',
      registeredAt: new Date().toISOString()
    };
    
    this.services.set(serviceName, service);
    
    // 注册路由
    endpoints.forEach(endpoint => {
      const routeKey = `${serviceName}.${endpoint.name}`;
      this.routes.set(routeKey, {
        service: serviceName,
        endpoint: endpoint.name,
        method: endpoint.method,
        path: endpoint.path
      });
    });
    
    return {
      success: true,
      serviceName,
      registeredEndpoints: endpoints.length
    };
  }

  async routeRequest(params) {
    const { serviceName, endpoint, data } = params;
    const routeKey = `${serviceName}.${endpoint}`;
    const route = this.routes.get(routeKey);
    
    if (!route) {
      throw new Error(`Route not found: ${routeKey}`);
    }
    
    const service = this.services.get(serviceName);
    if (!service || service.status !== 'active') {
      throw new Error(`Service ${serviceName} is not available`);
    }
    
    // 模拟服务调用
    await new Promise(resolve => setTimeout(resolve, Math.random() * 1000));

    return {
      success: true,
      service: serviceName,
      endpoint,
      data: data,
      timestamp: new Date().toISOString(),
      responseTime: Math.random() * 100
    };
  }

  getServiceStatus(params) {
    const { serviceName } = params;
    const service = this.services.get(serviceName);
    
    if (!service) {
      throw new Error(`Service ${serviceName} not found`);
    }
    
    return {
      name: service.name,
      status: service.status,
      baseUrl: service.baseUrl,
      registeredAt: service.registeredAt,
      endpointCount: service.endpoints.length
    };
  }
}

// 使用示例
async function gatewayExample() {
  const wrapper = new InstanceInvoker({
    enableValidation: true
  });

  const gateway = new ServiceGateway();
  wrapper.setInstance(gateway);

  // 注册服务
  const registerResult = wrapper.callMethod('registerService', {
    serviceName: 'user-service',
    baseUrl: 'https://api.example.com/users',
    endpoints: [
      { name: 'createUser', method: 'POST', path: '/users' },
      { name: 'getUser', method: 'GET', path: '/users/:id' },
      { name: 'updateUser', method: 'PUT', path: '/users/:id' }
    ],
    healthCheck: '/health'
  });

  if (registerResult.success) {
    console.log('服务注册成功:', registerResult.result);
    
    // 路由请求
    const routeResult = await wrapper.callMethodAsync('routeRequest', {
      serviceName: 'user-service',
      endpoint: 'createUser',
      data: { name: 'John Doe', email: 'john@example.com' }
    });
    
    if (routeResult.success) {
      console.log('请求路由成功:', routeResult.result);
    }
    
    // 查询服务状态
    const statusResult = wrapper.callMethod('getServiceStatus', {
      serviceName: 'user-service'
    });
    
    if (statusResult.success) {
      console.log('服务状态:', statusResult.result);
    }
  }
}
```

## 🔧 高级集成示例

### 1. 多服务协调

```javascript
class ServiceOrchestrator {
  constructor() {
    this.userService = new UserManagementService();
    this.ecommerceService = new EcommerceService();
    this.gateway = new ServiceGateway();
  }

  async createUserWithOrder(params) {
    const { userData, orderData } = params;
    
    // 创建用户
    const userResult = this.userService.createUser(userData);
    if (!userResult) {
      throw new Error('Failed to create user');
    }
    
    // 创建订单
    const orderResult = this.ecommerceService.createOrder({
      ...orderData,
      customerId: userResult.id
    });
    
    if (!orderResult) {
      // 回滚：删除已创建的用户
      // this.userService.deleteUser(userResult.id);
      throw new Error('Failed to create order');
    }
    
    return {
      user: userResult,
      order: orderResult,
      success: true
    };
  }

  async processCompleteOrder(params) {
    const { userData, orderData, paymentData } = params;
    
    try {
      // 1. 创建用户和订单
      const createResult = await this.createUserWithOrder({
        userData,
        orderData
      });
      
      // 2. 处理支付
      const paymentResult = await this.ecommerceService.processPayment({
        orderId: createResult.order.id,
        ...paymentData
      });
      
      return {
        success: true,
        user: createResult.user,
        order: createResult.order,
        payment: paymentResult
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// 使用示例
async function orchestrationExample() {
  const wrapper = new InstanceInvoker({
    enableValidation: true
  });

  const orchestrator = new ServiceOrchestrator();
  wrapper.setInstance(orchestrator);

  const result = await wrapper.callMethodAsync('processCompleteOrder', {
    userData: {
      name: 'Jane Smith',
      email: 'jane@example.com',
      age: 30
    },
    orderData: {
      items: [
        { productId: 'product_1', quantity: 1 }
      ],
      shippingAddress: {
        street: '456 Oak Ave',
        city: 'Los Angeles',
        zipCode: '90210'
      }
    },
    paymentData: {
      paymentMethod: 'credit_card',
      amount: 99.99
    }
  });

  if (result.success) {
    console.log('完整订单处理成功:', result.value);
  } else {
    console.error('订单处理失败:', result.error);
  }
}
```

### 2. 错误处理和重试机制

```javascript
class ResilientService {
  async unreliableOperation(params) {
    const { operation, retryCount = 0 } = params;
    
    // 模拟不稳定的操作
    if (Math.random() < 0.3) { // 30% 失败率
      throw new Error(`Operation ${operation} failed (attempt ${retryCount + 1})`);
    }
    
    return {
      success: true,
      operation,
      attempt: retryCount + 1,
      result: `Operation ${operation} completed successfully`
    };
  }

  async retryOperation(params) {
    const { operation, maxRetries = 3 } = params;
    let lastError;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const result = await this.unreliableOperation({
          operation,
          retryCount: attempt
        });
        
        return {
          success: true,
          result,
          attempts: attempt + 1
        };
      } catch (error) {
        lastError = error;
        console.log(`Attempt ${attempt + 1} failed: ${error.message}`);
        
        if (attempt < maxRetries - 1) {
          // 指数退避
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
        }
      }
    }
    
    return {
      success: false,
      error: lastError.message,
      attempts: maxRetries
    };
  }
}

// 使用示例
async function resilienceExample() {
  const wrapper = new InstanceInvoker({
    enableValidation: true
  });

  const resilientService = new ResilientService();
  wrapper.setInstance(resilientService);

  const result = await wrapper.callMethodAsync('retryOperation', {
    operation: 'data-processing',
    maxRetries: 3
  });

  if (result.success) {
    console.log('操作成功:', result.value);
  } else {
    console.error('操作最终失败:', result.error);
  }
}
```

## 🔗 相关文档

- **[基础使用指南](./01-getting-started.md)** - 快速开始
- **[核心概念](./02-core-concepts.md)** - 理解基本概念
- **[方法调用与参数处理](./04-method-calling.md)** - 方法调用机制
- **[高级特性](./05-advanced-features.md)** - 高级功能
- **[故障排除与最佳实践](./07-troubleshooting-and-best-practices.md)** - 问题排查

---

**开始使用**: 建议从 **[基础使用指南](./01-getting-started.md)** 开始，然后根据您的需求选择相应的专题文档。
