import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'node:crypto';
import { Repository } from 'typeorm';
import { GuestVisit } from '../guest-visits/entities/guest-visit.entity';
import { GuestVisitRegistrationStatus } from '../guest-visits/enums/guest-visit-registration-status.enum';
import { GuestPdf } from './guest-pdf.entity';
@Injectable()
export class GuestPdfsService {
  constructor(
    @InjectRepository(GuestPdf) private readonly pdfs: Repository<GuestPdf>,
    @InjectRepository(GuestVisit)
    private readonly visits: Repository<GuestVisit>,
  ) {}
  async info(id: number) {
    const pdf = await this.pdfs.findOneBy({ guestVisitId: id });
    return { savedAt: pdf?.savedAt ?? null };
  }
  async get(id: number): Promise<Buffer> {
    const pdf = await this.pdfs.findOne({
      where: { guestVisitId: id },
      select: { content: true },
    });
    if (!pdf)
      throw new NotFoundException('Ehhez a látogatáshoz nincs mentett PDF.');
    return pdf.content;
  }
  async save(id: number, content: Buffer, savedBy: string): Promise<Buffer> {
    if (
      !Buffer.isBuffer(content) ||
      content.length > 10 * 1024 * 1024 ||
      content.subarray(0, 5).toString() !== '%PDF-' ||
      !content.subarray(-1024).includes(Buffer.from('%%EOF'))
    ) {
      throw new BadRequestException(
        'Érvényes, legfeljebb 10 MB méretű PDF szükséges.',
      );
    }
    const visit = await this.visits.findOne({
      where: { id },
      select: { id: true, signedAt: true, registrationStatus: true },
    });
    if (!visit) throw new NotFoundException('A látogatás nem található.');
    if (
      visit.registrationStatus !== GuestVisitRegistrationStatus.Completed ||
      !visit.signedAt
    )
      throw new ConflictException(
        'PDF csak aláírt, befejezett regisztrációhoz menthető.',
      );
    // The primary key prevents replacing an archived file, including concurrent retries.
    await this.pdfs
      .createQueryBuilder()
      .insert()
      .into(GuestPdf)
      .values({
        guestVisitId: id,
        content,
        savedBy,
        sha256: createHash('sha256').update(content).digest('hex'),
      })
      .orIgnore()
      .execute();
    const stored = await this.pdfs.findOneOrFail({
      where: { guestVisitId: id },
      select: { content: true, savedBy: true },
    });
    // A retry returns only this operator's own archive, never another operator's document.
    if (stored.savedBy !== savedBy)
      throw new ForbiddenException(
        'A PDF már mentve van; az admin felületen érhető el.',
      );
    return stored.content;
  }
}
