import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EmailRecipientList } from './email-list.entity';

export function changeAddresses(
  addresses: string,
  action: 'add' | 'edit' | 'remove',
  email: string,
  previousEmail?: string,
): string {
  const list = addresses ? addresses.split(';') : [];
  const target = (previousEmail ?? email).toLowerCase();
  const index = list.findIndex((value) => value.toLowerCase() === target);
  if (action !== 'add' && index < 0)
    throw new NotFoundException('EMAIL_NOT_FOUND');
  if (
    action !== 'remove' &&
    list.some(
      (value, i) =>
        value.toLowerCase() === email.toLowerCase() &&
        (action === 'add' || i !== index),
    )
  ) {
    throw new ConflictException('EMAIL_ALREADY_EXISTS');
  }
  if (action === 'add') {
    if (list.length >= 100) throw new BadRequestException('EMAIL_LIST_FULL');
    list.push(email);
  } else if (action === 'edit') list[index] = email;
  else list.splice(index, 1);
  return list.join(';');
}

@Injectable()
export class EmailListService {
  constructor(
    @InjectRepository(EmailRecipientList)
    private readonly repository: Repository<EmailRecipientList>,
  ) {}

  async get() {
    const row = await this.repository.findOneByOrFail({ id: 1 });
    return { emails: row.addresses ? row.addresses.split(';') : [] };
  }

  async change(
    action: 'add' | 'edit' | 'remove',
    email: string,
    previousEmail?: string,
  ) {
    return this.repository.manager.transaction(async (manager) => {
      const row = await manager.findOneOrFail(EmailRecipientList, {
        where: { id: 1 },
        lock: { mode: 'pessimistic_write' },
      });
      row.addresses = changeAddresses(
        row.addresses,
        action,
        email,
        previousEmail,
      );
      await manager.save(row);
      return { emails: row.addresses ? row.addresses.split(';') : [] };
    });
  }
}
