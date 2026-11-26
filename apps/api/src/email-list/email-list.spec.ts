import {
  ConflictException,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { EmailAddressDto } from './email-list.dto';
import { changeAddresses } from './email-list.service';

describe('Email recipient list', () => {
  it('adds, edits, removes and clears a string list', () => {
    let value = changeAddresses('', 'add', 'one@example.com');
    value = changeAddresses(value, 'add', 'two@example.com');
    expect(value).toBe('one@example.com;two@example.com');
    value = changeAddresses(
      value,
      'edit',
      'three@example.com',
      'one@example.com',
    );
    value = changeAddresses(value, 'remove', 'two@example.com');
    expect(value).toBe('three@example.com');
    expect(changeAddresses(value, 'remove', 'three@example.com')).toBe('');
  });
  it('rejects case-insensitive duplicates, including during edits', () => {
    expect(() =>
      changeAddresses('one@example.com', 'add', 'ONE@example.com'),
    ).toThrow(ConflictException);
    expect(() =>
      changeAddresses(
        'one@example.com;two@example.com',
        'edit',
        'ONE@example.com',
        'two@example.com',
      ),
    ).toThrow(ConflictException);
    expect(
      changeAddresses(
        'one@example.com',
        'edit',
        'ONE@example.com',
        'one@example.com',
      ),
    ).toBe('ONE@example.com');
  });
  it('rejects stale edits and deletions', () => {
    expect(() =>
      changeAddresses('', 'edit', 'one@example.com', 'old@example.com'),
    ).toThrow(NotFoundException);
    expect(() => changeAddresses('', 'remove', 'one@example.com')).toThrow(
      NotFoundException,
    );
  });
  it('trims valid input and rejects malformed or delimiter-containing input', async () => {
    const pipe = new ValidationPipe({ transform: true, whitelist: true });
    const metadata = { type: 'body' as const, metatype: EmailAddressDto };
    await expect(
      pipe.transform({ email: ' one@example.com ' }, metadata),
    ).resolves.toMatchObject({ email: 'one@example.com' });
    for (const email of [
      '',
      'bad',
      'one@example.com;two@example.com',
      '"one;two"@example.com',
      null,
    ]) {
      await expect(pipe.transform({ email }, metadata)).rejects.toThrow();
    }
  });
});
