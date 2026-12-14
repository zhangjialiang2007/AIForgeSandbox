import { InstanceInvoker } from '@/instance-invoker';

describe('InstanceInvoker exports mapping', () => {
	it('should expose exports from options via getExports', () => {
		const exportsMap = {
			foo: () => 123,
			bar: 'value'
		};

		const invoker = new InstanceInvoker({
			exports: exportsMap
		});

		const result = invoker.getExports();

		expect(result).toEqual(exportsMap);

		// 修改返回对象不应影响内部存储
		(result as any).foo = () => 456;
		(result as any).baz = 'new';

		const result2 = invoker.getExports();
		expect((result2 as any).baz).toBeUndefined();
		expect(typeof (result2 as any).foo).toBe('function');
		expect((result2 as any).foo()).toBe(123);
	});

	it('should update exports when updateOptions is called', () => {
		const invoker = new InstanceInvoker();

		expect(invoker.getExports()).toEqual({});

		const newExports = {
			alpha: 1,
			beta: 2
		};

		invoker.updateOptions({ exports: newExports });

		const result = invoker.getExports();
		expect(result).toEqual(newExports);
	});

	it('should support class constructors in exports', () => {
		class TestClass {
			value: number;
			constructor(value: number) {
				this.value = value;
			}
		}

		const invoker = new InstanceInvoker({
			exports: {
				TestClass
			}
		});

		const exportsMap = invoker.getExports() as { TestClass: typeof TestClass };
		expect(typeof exportsMap.TestClass).toBe('function');

		const instance = new exportsMap.TestClass(42);
		expect(instance).toBeInstanceOf(TestClass);
		expect(instance.value).toBe(42);
	});
});

