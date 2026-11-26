import { ConflictException } from '@nestjs/common';
import { IsNull, LessThanOrEqual, Repository } from 'typeorm';
import { GuestVisitsService } from './guest-visits.service';
import { GuestCheckoutScheduler } from './guest-checkout.scheduler';
import { GuestVisit } from './entities/guest-visit.entity';
import { GuestVisitRegistrationStatus as Status } from './enums/guest-visit-registration-status.enum';

describe('Automatic checkout', () => {
  it('routes overdue visits through the SIS-aware checkout', async () => {
    const find = jest.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]);
    const service = new GuestVisitsService({ find } as unknown as Repository<GuestVisit>, null!, null!, null!, null!, null!);
    const checkout = jest.spyOn(service, 'checkOut').mockResolvedValue({} as GuestVisit);
    const now = new Date('2026-10-25T13:00:00Z');
    expect(await service.checkOutOverdue(now)).toBe(2);
    expect(find).toHaveBeenCalledWith({ where: {
      registrationStatus: Status.Completed, checkedOutAt: IsNull(),
      departureAt: LessThanOrEqual(new Date('2026-10-24T13:00:00Z')),
    } });
    expect(checkout).toHaveBeenCalledWith(1);
    expect(checkout).toHaveBeenCalledWith(2);
  });

  it('does not overwrite a checkout completed concurrently with manual checkout', async () => {
    const repository = {
      findOne: jest.fn().mockResolvedValue({ id: 1, registrationStatus: Status.Completed, checkedOutAt: null }),
      update: jest.fn().mockResolvedValue({ affected: 0 }),
    };
    const service = new GuestVisitsService(repository as unknown as Repository<GuestVisit>, null!, null!, null!, null!, { ensureCreated: jest.fn(), ensureDeleted: jest.fn() } as any);
    await expect(service.checkOut(1)).rejects.toBeInstanceOf(ConflictException);
    expect(repository.update).toHaveBeenCalledWith({ id: 1, checkedOutAt: IsNull(), registrationStatus: Status.Completed }, { checkedOutAt: expect.any(Date) });
  });

  it('runs at startup and every minute and stops on shutdown', async () => {
    jest.useFakeTimers();
    const checkOutOverdue = jest.fn().mockResolvedValue(0);
    const scheduler = new GuestCheckoutScheduler({ checkOutOverdue } as unknown as GuestVisitsService);
    try {
      scheduler.onApplicationBootstrap();
      expect(checkOutOverdue).toHaveBeenCalledTimes(1);
      await jest.advanceTimersByTimeAsync(60_000);
      expect(checkOutOverdue).toHaveBeenCalledTimes(2);
      scheduler.onModuleDestroy();
      await jest.advanceTimersByTimeAsync(60_000);
      expect(checkOutOverdue).toHaveBeenCalledTimes(2);
    } finally { scheduler.onModuleDestroy(); jest.useRealTimers(); }
  });

  it('does not overlap slow runs', async () => {
    jest.useFakeTimers();
    let complete!: (count: number) => void;
    const checkOutOverdue = jest.fn().mockImplementation(() => new Promise<number>(resolve => { complete = resolve; }));
    const scheduler = new GuestCheckoutScheduler({ checkOutOverdue } as unknown as GuestVisitsService);
    try {
      scheduler.onApplicationBootstrap();
      await jest.advanceTimersByTimeAsync(120_000);
      expect(checkOutOverdue).toHaveBeenCalledTimes(1);
      complete(0);
      await jest.advanceTimersByTimeAsync(60_000);
      expect(checkOutOverdue).toHaveBeenCalledTimes(2);
      complete(0);
    } finally { scheduler.onModuleDestroy(); jest.useRealTimers(); }
  });
  it('does not mark the guest checked out if SIS deletion fails', async () => {
    const repository = { findOne: jest.fn().mockResolvedValue({ id: 1, registrationStatus: Status.Completed, checkedOutAt: null }), update: jest.fn() };
    const service = new GuestVisitsService(repository as any, null!, null!, null!, null!, { ensureDeleted: jest.fn().mockRejectedValue(new Error('SIS unavailable')) } as any);
    await expect(service.checkOut(1)).rejects.toThrow('SIS unavailable');
    expect(repository.update).not.toHaveBeenCalled();
  });

});
