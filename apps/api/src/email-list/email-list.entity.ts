import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('email_recipient_list')
export class EmailRecipientList {
  @PrimaryColumn()
  id!: number;

  @Column({ type: 'text', default: '' })
  addresses!: string;
}
