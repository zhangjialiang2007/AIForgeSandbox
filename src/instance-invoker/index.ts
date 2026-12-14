// Export all types and interfaces
export type {
	InstanceInvokerOptions,
	InstanceMethodInfo,
	MethodCallResult,
	MethodSignatureInfo,
	ParameterConversionResult,
	ParameterConverterOptions,
	TypeConverter,
	TypeConverterRegistration,
	CallMethodOptions,
	JsonSchemaProperty,
	JsonSchema,
	UpdateClassDescriptionOptions,
	UpdateClassDescriptionResult,
	InterfaceValidationResult,
	InterfaceValidationErrorDetail,
	ExpectedMethodSignature,
	ExpectedPropertySignature
} from './types';

// Export enums
export { MethodParameterPattern, InterfaceValidationErrorType } from './types';

// Export classes
export { InstanceInvoker } from './instance-invoker';
export { ParameterConverter } from './parameter-converter';
export { InterfaceValidator } from './interface-validator';
export { InterfaceValidationError } from './interface-validation-error';

// Export new modular components
export { JSDocParser, JSDocMetadataManager } from 'ai-forge-parser';
export { TypeConverterService } from './type-converter';
export { ParameterProcessor } from './parameter-processor';
export { MethodSignatureDetector } from './method-signature-detector';
export { MethodExecutor } from './method-executor';
export { SchemaManager } from './schema-manager';
