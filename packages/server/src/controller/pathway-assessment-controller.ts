import type { Request, Response } from 'express';
import { pathwayAssessmentFormSchema } from '@contracts/shared/schemas/pathway-assessment-schema';
import { PathwayAssessmentService } from '../services/pathway-assessment-service';
import type { AuthRequest } from '../middleware/auth-middleware';

export class PathwayAssessmentController {
  private readonly service = PathwayAssessmentService;

  submitPathwayAssessment = async (req: AuthRequest, res: Response) => {
    try {
      const validatedData = pathwayAssessmentFormSchema.parse(req.body);
      const userId = req.user!.id;
      const result = await this.service.submitPathwayAssessment(
        userId,
        validatedData
      );

      if (!result) throw new Error('Could not save answers.');
      res.json({
        success: true,
        message: 'Answers saved.',
        data: {
          submissionId: String(result._id),
          savedAt: result.updatedAt.toISOString(),
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  };

  getPathwayAssessmentStatus = async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const isCompleted = await this.service.getPathwayAssessmentStatus(userId);

      res.json({
        success: true,
        message: 'Assessment status fetched.',
        data: {
          completed: !!isCompleted?.completed,
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  };

  deletePathwayAssessment = async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const { id } = req.params as { id: string };
      const isCompleted = await this.service.deletePathwayAssessment(
        id,
        userId
      );

      if (!isCompleted.deletedCount)
        return res
          .status(404)
          .json({ success: false, message: 'Assessment not found.' });
      res.json({
        success: true,
        message: 'Pathway Assessment deleted successfully.',
        data: {
          completed: false,
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  };
}

export const assessmentController = new PathwayAssessmentController();
