# Backend Plan — NestJS

## Folder Structure

```
backend/
├── src/
│   ├── app.module.ts
│   ├── main.ts
│   ├── core/
│   │   ├── core.module.ts
│   │   ├── prisma/
│   │   │   └── prisma.service.ts
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts
│   │   │   └── roles.guard.ts
│   │   ├── decorators/
│   │   │   ├── current-user.decorator.ts
│   │   │   ├── roles.decorator.ts
│   │   │   └── check-policy.decorator.ts
│   │   ├── policies/
│   │   │   ├── policy.interface.ts
│   │   │   ├── policy.guard.ts
│   │   │   ├── project-owner.policy.ts
│   │   │   └── todo-owner.policy.ts
│   │   ├── interceptors/
│   │   │   └── transform.interceptor.ts
│   │   └── filters/
│   │       └── http-exception.filter.ts
│   └── modules/
│       ├── auth/
│       │   ├── auth.module.ts
│       │   ├── auth.controller.ts
│       │   ├── auth.service.ts
│       │   ├── strategies/
│       │   │   └── supabase-jwt.strategy.ts
│       │   └── dto/
│       │       └── register.dto.ts
│       ├── users/
│       │   ├── users.module.ts
│       │   └── users.service.ts
│       ├── projects/
│       │   ├── projects.module.ts
│       │   ├── projects.controller.ts
│       │   ├── projects.service.ts
│       │   └── dto/
│       │       ├── create-project.dto.ts
│       │       └── update-project.dto.ts
│       └── todos/
│           ├── todos.module.ts
│           ├── todos.controller.ts
│           ├── todos.service.ts
│           └── dto/
│               ├── create-todo.dto.ts
│               ├── update-todo.dto.ts
│               └── todo-filter.dto.ts
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── test/
│   └── app.e2e-spec.ts
├── .env
├── .env.example
└── package.json
```

## Key Code Snippets

### `main.ts`

```typescript
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './core/filters/http-exception.filter';
import { TransformInterceptor } from './core/interceptors/transform.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');

  // Global validation pipe — whitelist strips unknown properties
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  app.enableCors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  });

  // Swagger
  const config = new DocumentBuilder()
    .setTitle('Todo API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

### `core/prisma/prisma.service.ts`

```typescript
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient
  implements OnModuleInit, OnModuleDestroy {

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

### `core/guards/jwt-auth.guard.ts`

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('supabase-jwt') {
  handleRequest(err: any, user: any) {
    if (err || !user) {
      throw new UnauthorizedException('Invalid or expired token');
    }
    return user;
  }
}
```

### `core/strategies/supabase-jwt.strategy.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../modules/users/users.service';

@Injectable()
export class SupabaseJwtStrategy extends PassportStrategy(
  Strategy,
  'supabase-jwt',
) {
  constructor(
    config: ConfigService,
    private usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get<string>('SUPABASE_JWT_SECRET'),
      ignoreExpiration: false,
    });
  }

  async validate(payload: { sub: string; email: string }) {
    // payload.sub = Supabase user UUID
    const user = await this.usersService.findById(payload.sub);
    if (!user) throw new Error('User not found in DB');
    return user; // attached to req.user
  }
}
```

### `core/policies/policy.guard.ts`

```typescript
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { CHECK_POLICY_KEY, IPolicy } from './policy.interface';

@Injectable()
export class PolicyGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const policy = this.reflector.get<IPolicy>(
      CHECK_POLICY_KEY,
      context.getHandler(),
    );
    if (!policy) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const resourceId = request.params.id;

    // ADMIN bypasses all ownership checks
    if (user.role === 'ADMIN') return true;

    const allowed = await policy.check(user, resourceId, this.prisma);
    if (!allowed) throw new ForbiddenException('Access denied');
    return true;
  }
}
```

### `core/policies/policy.interface.ts`

```typescript
import { SetMetadata } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export const CHECK_POLICY_KEY = 'check_policy';

export interface IPolicy {
  check(user: any, resourceId: string, prisma: PrismaService): Promise<boolean>;
}

export const CheckPolicy = (policy: IPolicy) =>
  SetMetadata(CHECK_POLICY_KEY, policy);
```

### `core/policies/todo-owner.policy.ts`

```typescript
import { IPolicy } from './policy.interface';
import { PrismaService } from '../prisma/prisma.service';

export class TodoOwnerPolicy implements IPolicy {
  async check(user: any, todoId: string, prisma: PrismaService) {
    const todo = await prisma.todo.findUnique({ where: { id: todoId } });
    return todo?.userId === user.id;
  }
}
```

### `modules/todos/todos.controller.ts`

```typescript
import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, UseGuards, Req,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { PolicyGuard } from '../../core/policies/policy.guard';
import { CheckPolicy } from '../../core/policies/policy.interface';
import { TodoOwnerPolicy } from '../../core/policies/todo-owner.policy';
import { TodosService } from './todos.service';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { TodoFilterDto } from './dto/todo-filter.dto';
import { CurrentUser } from '../../core/decorators/current-user.decorator';

@ApiTags('todos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('projects/:projectId/todos')
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Get()
  findAll(
    @Param('projectId') projectId: string,
    @Query() filter: TodoFilterDto,
    @CurrentUser() user: any,
  ) {
    return this.todosService.findAll(projectId, user.id, filter);
  }

  @Post()
  create(
    @Param('projectId') projectId: string,
    @Body() dto: CreateTodoDto,
    @CurrentUser() user: any,
  ) {
    return this.todosService.create(projectId, user.id, dto);
  }

  @Patch(':id')
  @CheckPolicy(new TodoOwnerPolicy())
  @UseGuards(PolicyGuard)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTodoDto,
  ) {
    return this.todosService.update(id, dto);
  }

  @Delete(':id')
  @CheckPolicy(new TodoOwnerPolicy())
  @UseGuards(PolicyGuard)
  remove(@Param('id') id: string) {
    return this.todosService.remove(id);
  }
}
```

### `modules/todos/dto/create-todo.dto.ts`

```typescript
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString, IsNotEmpty, IsOptional, IsEnum,
  IsDateString, MaxLength,
} from 'class-validator';
import { TodoStatus, Priority } from '@prisma/client';

export class CreateTodoDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ enum: TodoStatus })
  @IsEnum(TodoStatus)
  @IsOptional()
  status?: TodoStatus;

  @ApiPropertyOptional({ enum: Priority })
  @IsEnum(Priority)
  @IsOptional()
  priority?: Priority;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  dueDate?: string;
}
```

### `modules/todos/dto/todo-filter.dto.ts`

```typescript
import { IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { TodoStatus, Priority } from '@prisma/client';

export class TodoFilterDto {
  @IsOptional()
  @IsEnum(TodoStatus)
  status?: TodoStatus;

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 20;

  @IsOptional()
  @IsEnum(['createdAt', 'dueDate', 'priority', 'title'])
  sortBy?: string = 'createdAt';

  @IsOptional()
  @IsEnum(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';
}
```

### `modules/todos/todos.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { TodoFilterDto } from './dto/todo-filter.dto';

@Injectable()
export class TodosService {
  constructor(private prisma: PrismaService) {}

  async findAll(projectId: string, userId: string, filter: TodoFilterDto) {
    const { status, priority, page, pageSize, sortBy, sortOrder } = filter;
    const skip = (page - 1) * pageSize;

    const where = {
      projectId,
      userId,
      ...(status && { status }),
      ...(priority && { priority }),
    };

    const [data, total] = await Promise.all([
      this.prisma.todo.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.todo.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  create(projectId: string, userId: string, dto: CreateTodoDto) {
    return this.prisma.todo.create({
      data: { ...dto, projectId, userId },
    });
  }

  update(id: string, dto: UpdateTodoDto) {
    return this.prisma.todo.update({
      where: { id },
      data: dto,
    });
  }

  remove(id: string) {
    return this.prisma.todo.delete({ where: { id } });
  }
}
```

### `core/filters/http-exception.filter.ts`

```typescript
import {
  ExceptionFilter, Catch, ArgumentsHost,
  HttpException, HttpStatus, Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

    if (status >= 500) {
      this.logger.error(exception);
    }

    response.status(status).json({
      statusCode: status,
      message:
        typeof message === 'object' && 'message' in (message as object)
          ? (message as any).message
          : message,
      timestamp: new Date().toISOString(),
    });
  }
}
```

### `core/interceptors/transform.interceptor.ts`

```typescript
import {
  Injectable, NestInterceptor, ExecutionContext, CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((result) => {
        // Service already returns { data, meta } for paginated responses
        // For non-paginated, wrap in { data }
        if (result && 'data' in result) return result;
        return { data: result };
      }),
    );
  }
}
```

### `app.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import * as Joi from 'joi';
import { CoreModule } from './core/core.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { TodosModule } from './modules/todos/todos.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        DATABASE_URL: Joi.string().required(),
        DIRECT_URL: Joi.string().required(),
        SUPABASE_JWT_SECRET: Joi.string().required(),
        SUPABASE_URL: Joi.string().uri().required(),
        FRONTEND_URL: Joi.string().uri().required(),
        NODE_ENV: Joi.string()
          .valid('development', 'production', 'test')
          .default('development'),
        PORT: Joi.number().default(3000),
      }),
    }),
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 60000, limit: 3 },   // auth endpoints
      { name: 'medium', ttl: 60000, limit: 60 },  // data endpoints
    ]),
    CoreModule,
    AuthModule,
    UsersModule,
    ProjectsModule,
    TodosModule,
  ],
})
export class AppModule {}
```
